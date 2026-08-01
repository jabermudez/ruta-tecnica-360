const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

// Present the learning journey from context to summary and then to detailed practice.
const heroSection = $('#inicio');
const metricsSection = $('.metrics');
const importanceSection = $('#importancia');
const flowSection = $('#flujo');
const protocolSection = $('#protocolo');
heroSection.after(metricsSection, importanceSection);
flowSection.after(protocolSection);

const menuButton = $('.menu-button');
const nav = $('#main-nav');
menuButton.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(open));
});
$$('#main-nav a').forEach((link) => link.addEventListener('click', () => {
  nav.classList.remove('open');
  menuButton.setAttribute('aria-expanded', 'false');
}));

const checklist = $('#reception-checklist');
const checks = $$('input[data-check]', checklist);
const progressRing = $('.progress-ring');
const progressNumber = $('#progress-number');
const progressTitle = $('#progress-title');
const progressCopy = $('#progress-copy');
const storageKey = 'ruta-tecnica-checklist-v1';

function readProgress() {
  try { return JSON.parse(localStorage.getItem(storageKey)) || {}; }
  catch { return {}; }
}

function updateProgress() {
  const state = Object.fromEntries(checks.map((input) => [input.dataset.check, input.checked]));
  try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* Storage may be disabled. */ }
  const completed = checks.filter((input) => input.checked).length;
  const percent = Math.round((completed / checks.length) * 100);
  progressRing.style.setProperty('--progress', percent);
  progressNumber.textContent = `${percent}%`;
  if (completed === 0) {
    progressTitle.textContent = 'Listo para comenzar';
    progressCopy.textContent = 'Complete los controles antes de trasladar el equipo al taller.';
  } else if (completed < checks.length) {
    progressTitle.textContent = `${completed} de ${checks.length} controles`;
    progressCopy.textContent = 'Continúe en orden; documente cualquier control que no pueda ejecutar.';
  } else {
    progressTitle.textContent = 'Ingreso verificado';
    progressCopy.textContent = 'El equipo puede etiquetarse y trasladarse al área asignada.';
  }
}

const saved = readProgress();
checks.forEach((input) => {
  input.checked = Boolean(saved[input.dataset.check]);
  input.addEventListener('change', updateProgress);
});
updateProgress();
$('#reset-checklist').addEventListener('click', () => {
  checks.forEach((input) => { input.checked = false; });
  updateProgress();
  showToast('Checklist reiniciado');
});

const priorities = {
  p1: { label: 'P1 · Crítica', response: 'Hasta 15 minutos', solution: 'Hasta 2 horas', example: 'Servidor o facturación fuera de línea; la operación está detenida.' },
  p2: { label: 'P2 · Alta', response: 'Hasta 30 minutos', solution: 'Hasta 6 horas', example: 'Equipo principal fuera de servicio con una alternativa temporal limitada.' },
  p3: { label: 'P3 · Media', response: 'Hasta 2 horas', solution: 'Hasta 24 horas', example: 'Puerto secundario defectuoso; el trabajo puede continuar.' },
  p4: { label: 'P4 · Baja', response: 'Hasta 4 horas', solution: 'Hasta 48 horas', example: 'Mantenimiento preventivo o instalación que puede programarse.' }
};

$$('[data-priority]').forEach((button) => button.addEventListener('click', () => {
  const key = button.dataset.priority;
  const data = priorities[key];
  $$('[data-priority]').forEach((item) => {
    const selected = item === button;
    item.classList.toggle('selected', selected);
    item.setAttribute('aria-checked', String(selected));
  });
  const badge = $('#priority-badge');
  badge.className = `priority-badge ${key}`;
  badge.textContent = data.label;
  $('#response-time').textContent = data.response;
  $('#solution-time').textContent = data.solution;
  $('#priority-example').textContent = data.example;
}));

const search = $('#manual-search');
const cards = $$('.manual-card');
search.addEventListener('input', () => {
  const query = search.value.trim().toLocaleLowerCase('es');
  let visible = 0;
  cards.forEach((card) => {
    const content = `${card.dataset.search} ${card.textContent}`.toLocaleLowerCase('es');
    const match = !query || content.includes(query);
    card.hidden = !match;
    if (match) visible += 1;
  });
  $('#empty-search').hidden = visible !== 0;
});

const now = new Date();
const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
$('#received-at').value = localDate;
$('#order-number').value = `TS-${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-01`;

$('#print-order').addEventListener('click', () => {
  document.body.classList.add('printing-reception');
  window.print();
  setTimeout(() => document.body.classList.remove('printing-reception'), 300);
});

$('#clear-order').addEventListener('click', () => {
  $('#service-order').reset();
  $('#received-at').value = localDate;
  showToast('Orden limpia y lista para un nuevo ingreso');
});

const technicalOrder = $('#technical-order');
const techStorageKey = 'ruta-tecnica-orden-tecnica-v2';
const techStatus = $('#tech-draft-status');

function collectForm(form) {
  const data = {};
  [...form.elements].forEach((element) => {
    if (!element.name) return;
    data[element.name] = element.type === 'checkbox' ? element.checked : element.value;
  });
  return data;
}

function restoreForm(form, data) {
  [...form.elements].forEach((element) => {
    if (!element.name || !(element.name in data)) return;
    if (element.type === 'checkbox') element.checked = Boolean(data[element.name]);
    else element.value = data[element.name];
  });
}

try {
  const savedTechOrder = JSON.parse(localStorage.getItem(techStorageKey) || 'null');
  if (savedTechOrder) {
    restoreForm(technicalOrder, savedTechOrder);
    techStatus.textContent = 'Borrador local recuperado.';
  }
} catch { techStatus.textContent = 'El almacenamiento local no está disponible.'; }

let techSaveTimer;
function saveTechDraft() {
  clearTimeout(techSaveTimer);
  techSaveTimer = setTimeout(() => {
    try {
      localStorage.setItem(techStorageKey, JSON.stringify(collectForm(technicalOrder)));
      techStatus.textContent = `Borrador guardado localmente · ${new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}`;
    } catch { techStatus.textContent = 'No fue posible guardar el borrador local.'; }
  }, 350);
}
technicalOrder.addEventListener('input', saveTechDraft);
technicalOrder.addEventListener('change', saveTechDraft);

$('#print-tech-order').addEventListener('click', () => {
  document.body.classList.add('printing-tech');
  window.print();
  setTimeout(() => document.body.classList.remove('printing-tech'), 300);
});

$('#clear-tech-order').addEventListener('click', () => {
  technicalOrder.reset();
  try { localStorage.removeItem(techStorageKey); } catch { /* Ignore unavailable storage. */ }
  techStatus.textContent = 'Orden técnica limpia.';
  showToast('Orden técnica lista para un nuevo servicio');
});

const missions = [
  {
    tag: 'Recepción segura',
    title: 'El portátil mojado',
    objective: 'Identificar el riesgo antes de probar el equipo.',
    story: 'Un cliente entrega un portátil que recibió líquido hace una hora. Pide que lo enciendan inmediatamente para saber si todavía funciona. ¿Qué debe hacer recepción?',
    options: [
      'Encenderlo rápidamente y apagarlo si se escucha un ruido.',
      'No energizarlo; registrar el líquido, aislarlo y escalar la evaluación.',
      'Conectarlo a otro cargador para descartar un problema de energía.'
    ],
    correct: 1,
    explanation: 'El líquido puede producir cortocircuitos y corrosión. La prueba de encendido aumentaría el daño. Se documenta el estado, se aísla el equipo y se traslada de forma segura.'
  },
  {
    tag: 'Inventario',
    title: '¿Dónde está el cargador?',
    objective: 'Proteger al cliente y al taller mediante evidencia.',
    story: 'El cliente entrega únicamente el portátil. Dice que probará el cargador en casa. ¿Cómo debe registrarse el ingreso?',
    options: [
      'Escribir solo “portátil recibido”; el cargador no es importante.',
      'Marcar “cargador no recibido” y confirmarlo con el cliente antes de firmar.',
      'Agregar un cargador genérico del taller al inventario del cliente.'
    ],
    correct: 1,
    explanation: 'La ausencia también es información. Registrar “no recibido” evita reclamaciones y permite que el técnico sepa qué pruebas no podrá realizar con el accesorio original.'
  },
  {
    tag: 'Priorización',
    title: 'Servidor de facturación detenido',
    objective: 'Clasificar según impacto y urgencia reales.',
    story: 'El servidor que procesa todas las ventas de una empresa no inicia y no existe sistema alterno. Al mismo tiempo hay tres mantenimientos preventivos programados. ¿Qué prioridad corresponde?',
    options: [
      'P4, porque todos deben respetar el orden de llegada.',
      'P3, porque es un solo equipo afectado.',
      'P1, con notificación inmediata y escalamiento.'
    ],
    correct: 2,
    explanation: 'La operación completa está detenida y no existe alternativa. Es un caso P1: debe identificarse de forma visible, comunicarse y asignarse sin quedar mezclado con trabajos programables.'
  },
  {
    tag: 'Datos y autorización',
    title: 'El disco está fallando',
    objective: 'Separar diagnóstico de autorización para borrar datos.',
    story: 'La prueba SMART advierte fallas graves del disco. El técnico cree que reinstalar el sistema puede ayudar, pero el cliente tiene archivos sin respaldo. ¿Cuál es el siguiente paso?',
    options: [
      'Formatear antes de que el disco falle por completo.',
      'Detener acciones intensivas, informar el riesgo y solicitar decisión sobre respaldo o recuperación.',
      'Copiar los archivos personales a una memoria del técnico sin informar.'
    ],
    correct: 1,
    explanation: 'Una alerta SMART indica riesgo. Se evita aumentar la carga sobre el disco, se informa al cliente y se obtiene autorización específica. Diagnosticar no autoriza formatear ni copiar datos.'
  },
  {
    tag: 'Cambio de alcance',
    title: 'Aparece una falla nueva',
    objective: 'Mantener la intervención dentro del alcance autorizado.',
    story: 'Durante el cambio de teclado autorizado, el técnico descubre que la batería está inflada y debe reemplazarse. El repuesto aumenta el costo y el tiempo. ¿Qué debe hacer?',
    options: [
      'Cambiarla y cobrar al final porque es una medida de seguridad.',
      'Ignorarla, cerrar el equipo y no mencionarla.',
      'Detenerse, documentar el riesgo, cotizar y obtener una nueva autorización.'
    ],
    correct: 2,
    explanation: 'El hallazgo modifica riesgo, costo y alcance. Debe documentarse y comunicarse. La nueva intervención solo puede comenzar cuando exista una aprobación verificable.'
  },
  {
    tag: 'Aseguramiento de Calidad',
    title: 'La reparación terminó',
    objective: 'Verificar el resultado antes de avisar al cliente.',
    story: 'El técnico reemplazó el sistema de refrigeración y el equipo ya enciende. ¿Qué evidencia permite declararlo listo para entrega?',
    options: [
      'Una fotografía del equipo encendido durante un minuto.',
      'La palabra del técnico que realizó la reparación.',
      'Pruebas de temperatura y estabilidad, repetición del síntoma y verificación de funciones relacionadas.'
    ],
    correct: 2,
    explanation: 'El Aseguramiento de Calidad (QA) debe comprobar que el síntoma no reaparece y que el equipo permanece estable. También revisa armado, limpieza y funciones que pudieron verse afectadas.'
  }
];

let missionIndex = 0;
let gameScore = 0;
let gameStreak = 0;

function renderMission() {
  const mission = missions[missionIndex];
  $('#game-level').textContent = `${missionIndex + 1} / ${missions.length}`;
  $('#game-score').textContent = gameScore;
  $('#game-streak').textContent = gameStreak;
  $('#game-progress-bar').style.width = `${(missionIndex / missions.length) * 100}%`;
  $('#mission-tag').textContent = mission.tag;
  $('#mission-title').textContent = mission.title;
  $('#mission-objective').textContent = mission.objective;
  $('#mission-story').textContent = mission.story;
  $('#mission-feedback').hidden = true;
  const options = $('#mission-options');
  options.innerHTML = '';
  mission.options.forEach((option, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mission-option';
    button.innerHTML = `<span>${String.fromCharCode(65 + index)}</span><strong></strong>`;
    button.querySelector('strong').textContent = option;
    button.addEventListener('click', () => answerMission(index));
    options.appendChild(button);
  });
}

function answerMission(selected) {
  const mission = missions[missionIndex];
  const buttons = $$('.mission-option', $('#mission-options'));
  buttons.forEach((button, index) => {
    button.disabled = true;
    if (index === mission.correct) button.classList.add('correct');
    if (index === selected && selected !== mission.correct) button.classList.add('wrong');
  });
  const isCorrect = selected === mission.correct;
  if (isCorrect) {
    const streakBonus = gameStreak > 0 ? 25 : 0;
    gameScore += 100 + streakBonus;
    gameStreak += 1;
    $('#feedback-title').textContent = streakBonus ? `¡Correcto! +100 y +${streakBonus} por racha` : '¡Correcto! +100 puntos';
  } else {
    gameStreak = 0;
    $('#feedback-title').textContent = 'Decisión riesgosa: revisemos por qué';
  }
  $('#game-score').textContent = gameScore;
  $('#game-streak').textContent = gameStreak;
  $('#feedback-copy').textContent = mission.explanation;
  $('#mission-feedback').hidden = false;
  $('#next-mission').textContent = missionIndex === missions.length - 1 ? 'Ver resultado →' : 'Siguiente misión →';
}

function finishGame() {
  $('.game-stage').hidden = true;
  $('#game-result').hidden = false;
  $('#game-progress-bar').style.width = '100%';
  $('#result-score').textContent = `${gameScore} puntos`;
  if (gameScore >= 650) {
    $('#result-medal').textContent = '★';
    $('#result-title').textContent = '¡Jefe de taller experto!';
    $('#result-message').textContent = 'Tomó decisiones seguras, trazables y centradas en el cliente. Está listo para orientar al equipo.';
  } else if (gameScore >= 450) {
    $('#result-medal').textContent = '✓';
    $('#result-title').textContent = 'Técnico responsable';
    $('#result-message').textContent = 'Comprende el flujo. Revise las explicaciones de las decisiones que interrumpieron su racha.';
  } else {
    $('#result-medal').textContent = '↻';
    $('#result-title').textContent = 'Aprendiz en entrenamiento';
    $('#result-message').textContent = 'Vuelva a intentarlo después de consultar el glosario y la ruta detallada del servicio.';
  }
}

$('#next-mission').addEventListener('click', () => {
  if (missionIndex === missions.length - 1) finishGame();
  else { missionIndex += 1; renderMission(); }
});

$('#restart-game').addEventListener('click', () => {
  missionIndex = 0; gameScore = 0; gameStreak = 0;
  $('.game-stage').hidden = false;
  $('#game-result').hidden = true;
  renderMission();
});

renderMission();

let toastTimer;
function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

$('#current-year').textContent = `© ${now.getFullYear()}`;
