// Contenido de la presentación (texto tomado del documento de clase).
// Glosario: una sola fuente para la tabla del glosario y para los términos resaltados.
// re = patrón (texto fuente de RegExp) con que se reconoce el término en los textos.
const GLOSSARY = [
  { key: 'adn', label: 'ADN', re: '\\bADN\\b', def: 'Ácido desoxirribonucleico; molécula que almacena la información genética.' },
  { key: 'cromatidas', label: 'Cromátidas hermanas', re: '[Cc]romátidas? hermanas?', def: 'Copias idénticas de un cromosoma duplicado, unidas hasta la anafase.' },
  { key: 'cinetocoro', label: 'Cinetocoro', re: '[Cc]inetocoros?', def: 'Estructura proteica del cromosoma donde se unen los microtúbulos del huso.' },
  { key: 'cdk', label: 'CDK', re: '\\bCDKs?\\b', def: 'Quinasa dependiente de ciclina; fosforila proteínas reguladoras.' },
  { key: 'cki', label: 'CKI', re: '\\bCKIs?\\b', def: 'Inhibidor de CDK; reduce la actividad de complejos ciclina–CDK.' },
  { key: 'mpf', label: 'MPF', re: '\\bMPF\\b', def: 'Complejo ciclina B–CDK1 que promueve la entrada en mitosis.' },
  { key: 'aneuploidia', label: 'Aneuploidía', re: '[Aa]neuploidía', def: 'Número anormal de cromosomas en una célula.' },
  { key: 'apoptosis', label: 'Apoptosis', re: '[Aa]poptosis', def: 'Proceso regulado de muerte celular.' }
];

// Slide = { id, type, title, concept?, image?, subtopics? }
// Subtopic = { id, label, html, image? }
const SLIDES = [
  {
    id: 'portada', type: 'cover', title: 'El ciclo celular',
    subtitle: 'Material organizado a partir de las diapositivas de clase y complementado con explicaciones breves para facilitar el estudio.',
    image: { src: 'img/portada.png', alt: 'Esquema circular del ciclo celular: fases G1, S, G2 y mitosis' }
  },
  { id: 'indice', type: 'index', title: 'Índice' },

  {
    id: 'concepto', type: 'topic', title: '1. Concepto y organización general',
    concept: 'El ciclo celular es la secuencia ordenada de acontecimientos por la que una célula crece, duplica su material genético y se divide para originar dos células hijas. Es un proceso continuo, coordinado por proteínas que se activan y desactivan en momentos específicos.',
    image: { src: 'img/ciclo.png', alt: 'Figura 1. Esquema general del ciclo celular', caption: 'Figura 1. Esquema general del ciclo celular. Las proporciones son orientativas; la duración real depende del tipo celular.' },
    subtopics: [
      { id: 'interfase', label: 'Interfase', html: '<p>Comprende G1, S y G2. En esta etapa la célula crece, realiza sus funciones y duplica el ADN.</p>' },
      { id: 'fase-m', label: 'Fase M', html: '<p>Comprende la mitosis y la citocinesis. Se distribuye el material genético duplicado y se separa el citoplasma.</p>' },
      { id: 'g0', label: 'G0', html: '<p>Estado fuera del ciclo proliferativo. Algunas células pueden regresar al ciclo si reciben señales adecuadas; otras permanecen diferenciadas y no vuelven a dividirse.</p>' },
      { id: 'estado-g0', label: 'Estado G0', html: '<p>G0 es un estado de reposo proliferativo. Puede ser reversible, como ocurre en ciertos hepatocitos, fibroblastos y linfocitos, que pueden reingresar a G1 ante señales apropiadas.</p><p>En células altamente diferenciadas, como muchas neuronas y fibras musculares, la salida puede ser permanente.</p>' }
    ]
  },

  {
    id: 'interfase', type: 'topic', title: '2. Interfase: G1, S y G2',
    image: { src: 'img/g1.png', alt: 'Esquema de la interfase: G1, S y G2 y fase mitótica' },
    subtopics: [
      { id: 'g1', label: 'Fase G1: crecimiento y preparación', html: '<p>Comienza después de la citocinesis. La célula mantiene una intensa actividad metabólica y evalúa si el ambiente permite continuar hacia la replicación.</p><ul><li>Aumenta su tamaño y sintetiza proteínas estructurales y enzimas metabólicas.</li><li>Produce ARN, membranas y otros componentes celulares; también duplica orgánulos.</li><li>Recibe y evalúa señales externas, disponibilidad de nutrientes y factores de crecimiento.</li><li>Produce ciclina D, que se asocia con CDK4/6 y favorece la progresión por G1.</li></ul><p><strong>Regulación molecular clave:</strong> el complejo ciclina D–CDK4/6 fosforila la proteína RB. Cuando RB se fosforila, libera al factor de transcripción E2F, que activa genes necesarios para preparar la fase S.</p><aside class="nota"><strong>Si las condiciones no son adecuadas:</strong> la célula puede detenerse, reparar problemas o entrar en G0.</aside>' },
      { id: 's', label: 'Fase S: síntesis del ADN', html: '<p>En la fase S se replica el ADN para que cada célula hija reciba una copia completa del genoma.</p><ul><li>Cada cromosoma se duplica y queda formado por dos cromátidas hermanas unidas por cohesinas.</li><li>La helicasa separa las hebras; la primasa coloca cebadores y las ADN polimerasas sintetizan las nuevas cadenas.</li><li>Se incorporan histonas y se organiza la cromatina recién sintetizada.</li><li>También se duplica el centrosoma, que contribuirá a organizar el huso mitótico.</li><li>La ciclina A–CDK2 ayuda a regular la replicación y evita que un mismo origen se active más de una vez por ciclo.</li></ul><p>La fidelidad de la replicación se apoya en la selección correcta de nucleótidos, la corrección de pruebas de las ADN polimerasas y sistemas de reparación de errores.</p>' },
      { id: 'g2', label: 'Fase G2: revisión previa a la mitosis', html: '<ul><li>La célula comprueba que la replicación del ADN haya terminado correctamente.</li><li>Se realiza crecimiento final y síntesis de proteínas necesarias para la mitosis.</li><li>Se produce tubulina y se reorganiza el citoesqueleto para preparar el huso mitótico.</li><li>Se acumula ciclina B, que al unirse a CDK1 forma el complejo MPF (factor promotor de la mitosis).</li></ul><p>La actividad de ciclina B–CDK1 impulsa la entrada en mitosis. Si se detecta daño o ADN sin replicar, esta actividad se inhibe y la célula permanece en G2.</p>' }
    ]
  },

  {
    id: 'fase-m', type: 'topic', title: '3. Fase M: mitosis y citocinesis',
    concept: 'La fase M distribuye el material genético duplicado y divide físicamente la célula. La mitosis se divide en cuatro etapas principales.',
    image: { src: 'img/mitosis.png', alt: 'Figura 2. Etapas de la mitosis', caption: 'Figura 2. Representación didáctica simplificada de las etapas de la mitosis. No está a escala.' },
    subtopics: [
      { id: 'profase', label: 'Profase', html: '<p>La cromatina se condensa y los cromosomas se hacen visibles. Se organiza el huso mitótico y los centrosomas se desplazan hacia polos opuestos.</p>' },
      { id: 'metafase', label: 'Metafase', html: '<p>Los cromosomas se alinean en la placa metafásica. Los microtúbulos del huso se unen a los cinetocoros.</p>' },
      { id: 'anafase', label: 'Anafase', html: '<p>Las cromátidas hermanas se separan y se desplazan hacia polos opuestos de la célula.</p>' },
      { id: 'telofase', label: 'Telofase', html: '<p>Los cromosomas llegan a los polos, comienzan a descondensarse y se reorganizan las envolturas nucleares.</p>' },
      { id: 'citocinesis', label: 'Citocinesis', html: '<p>Es la división del citoplasma, generalmente al final de la mitosis. En células animales, un anillo contráctil de actina y miosina forma un surco de segmentación. En células vegetales, vesículas se organizan en el centro y forman la placa celular, que dará origen a la nueva pared que separa las células hijas.</p><aside class="nota"><strong>Diferencia importante:</strong> la mitosis divide el núcleo y reparte los cromosomas; la citocinesis separa el citoplasma.</aside>' }
    ]
  },

  {
    id: 'checkpoints', type: 'topic', title: '4. Puntos de control del ciclo celular',
    concept: 'Los puntos de control (checkpoints) son mecanismos de vigilancia que verifican si las condiciones celulares son adecuadas para avanzar. Si detectan un problema, frenan o ralentizan el ciclo para permitir la corrección y evitar que se transmita material genético defectuoso.',
    image: { src: 'img/checkpoints.png', alt: 'Figura 3. Los cuatro puntos de control principales', caption: 'Figura 3. Resumen de los cuatro puntos de control principales.' },
    subtopics: [
      { id: 'g1s', label: 'G1/S (punto de restricción)', html: '<p>Verifica tamaño celular, nutrientes, señales de crecimiento y estado del ADN antes de iniciar la replicación. Si existe daño, ATM y ATR activan vías que incluyen CHK1/CHK2 y p53. p53 puede inducir p21, que inhibe complejos ciclina–CDK; RB permanece activa y E2F continúa bloqueado. La célula no entra en fase S hasta que el problema se resuelva.</p>' },
      { id: 'intra-s', label: 'Intra-S', html: '<p>Supervisa el avance de la replicación, el estado de las horquillas y la presencia de estrés replicativo o daño del ADN. La vía ATR–CHK1 puede ralentizar la replicación y limitar el inicio de nuevos orígenes mientras se estabilizan las horquillas y se procesa el problema.</p>' },
      { id: 'g2m', label: 'G2/M', html: '<p>Comprueba que el ADN esté completamente replicado y que no existan daños importantes, como roturas cromosómicas. Si se detecta un problema, ATM/ATR y CHK1/CHK2 contribuyen a inhibir ciclina B–CDK1 (MPF), evitando el inicio de la mitosis.</p>' },
      { id: 'huso', label: 'Huso mitótico', html: '<p>Antes de pasar de metafase a anafase, verifica que los cromosomas estén alineados, que ambos cinetocoros tengan unión bipolar a microtúbulos de polos opuestos y que exista tensión adecuada entre cromátidas hermanas.</p><p>Proteínas como MAD1, MAD2, BUB1, BUB3 y BUBR1 forman el complejo de control mitótico, que inhibe APC/C–CDC20 cuando hay uniones incorrectas. Así se evita la degradación prematura de securina; separasa permanece inactiva y las cohesinas mantienen unidas las cromátidas. Cuando todos los cromosomas están correctamente unidos, APC/C–CDC20 promueve la degradación de securina, se activa separasa y comienza la anafase.</p><aside class="nota"><strong>Si falla el control del huso:</strong> puede producirse una distribución desigual de cromosomas y aumentar el riesgo de aneuploidía.</aside>' }
    ]
  },

  {
    id: 'regulacion', type: 'topic', title: '5. Regulación molecular',
    concept: 'La progresión del ciclo celular depende de una red de proteínas reguladoras que funciona como un sistema de interruptores: ciclinas, quinasas dependientes de ciclinas (CDK), inhibidores de CDK (CKI), RB, E2F, p53 y APC/C.',
    image: { src: 'img/regulacion.png', alt: 'Figura 4. Regulación de la transición G1/S y respuesta al daño del ADN', caption: 'Figura 4. Esquema simplificado de la regulación de la transición G1/S y de la respuesta al daño del ADN.' },
    subtopics: [
      { id: 'ciclinas-cdk', label: 'Ciclinas y CDK', html: '<p>Las ciclinas son proteínas reguladoras cuya concentración cambia durante el ciclo. No tienen actividad enzimática por sí solas: se unen a CDK y regulan su actividad. Las CDK son quinasas que fosforilan proteínas específicas y modifican su función.</p><table><thead><tr><th>Complejo</th><th>Función principal</th></tr></thead><tbody><tr><td>Ciclina D–CDK4/6</td><td>Inicio de G1 y salida de G0; fosforila RB.</td></tr><tr><td>Ciclina E–CDK2</td><td>Transición G1/S; prepara la entrada en fase S.</td></tr><tr><td>Ciclina A–CDK2</td><td>Control de la replicación del ADN durante S.</td></tr><tr><td>Ciclina A–CDK1</td><td>Preparación para la mitosis.</td></tr><tr><td>Ciclina B–CDK1 (MPF)</td><td>Inicio y progresión de la mitosis.</td></tr></tbody></table>' },
      { id: 'rb-e2f', label: 'RB y E2F', html: '<ul><li>RB activa (hipofosforilada) se une a E2F y mantiene reprimidos los genes necesarios para la fase S.</li><li>La fosforilación de RB por complejos ciclina–CDK reduce su unión a E2F.</li><li>E2F libre activa la expresión de genes que participan en la replicación del ADN y en la transición G1/S.</li></ul>' },
      { id: 'cki', label: 'Inhibidores de CDK (CKI)', html: '<p>Los CKI frenan la actividad de los complejos ciclina–CDK. Se agrupan en dos familias:</p><ul><li><strong>Familia INK4:</strong> incluye p15, p16, p18 y p19; inhibe principalmente CDK4/6.</li><li><strong>Familia CIP/KIP:</strong> incluye p21, p27 y p57; puede inhibir distintos complejos, como ciclina E–CDK2, ciclina A–CDK2 y ciclina B–CDK1.</li></ul>' },
      { id: 'p53-p21', label: 'p53 y p21', html: '<p>Cuando se detecta daño en el ADN, p53 puede estimular la expresión de p21. p21 se une a complejos ciclina–CDK y reduce su actividad, lo que permite detener temporalmente el ciclo y dar tiempo a la reparación. Si el daño es irreparable, p53 puede activar apoptosis.</p>' },
      { id: 'apcc', label: 'APC/C', html: '<p>APC/C es un complejo que favorece la transición de metafase a anafase y la salida de mitosis mediante la degradación controlada de proteínas específicas. Su coactivador CDC20 ayuda a reconocer sustratos como la securina y la ciclina B. La degradación de securina permite activar separasa, que corta cohesinas y posibilita la separación de cromátidas hermanas.</p><aside class="nota"><strong>Aclaración de nomenclatura:</strong> en algunas diapositivas aparece “CDC2” asociado a APC/C. CDC2 es una denominación histórica de CDK1; el coactivador del APC/C que desencadena la transición metafase–anafase es CDC20. No deben confundirse CDC20 y CDK1.</aside>' }
    ]
  },

  {
    id: 'integracion', type: 'topic', title: '6. Integración y relevancia biológica',
    concept: 'La coordinación entre fases, puntos de control y reguladores asegura que la célula replique su ADN una sola vez y distribuya los cromosomas de manera adecuada. Cuando los sistemas de control se alteran, una célula puede proliferar sin responder a señales de detención, acumular errores cromosómicos o contribuir al desarrollo de cáncer.',
    image: { src: 'img/portada.png', alt: 'Esquema circular del ciclo celular' },
    subtopics: [
      { id: 'i-g1s', label: 'G1/S', html: '<p>G1/S decide si la célula está preparada para duplicar su ADN.</p>' },
      { id: 'i-intras', label: 'Intra-S', html: '<p>Intra-S vigila que la replicación avance de forma segura.</p>' },
      { id: 'i-g2m', label: 'G2/M', html: '<p>G2/M evita entrar en mitosis con ADN incompleto o dañado.</p>' },
      { id: 'i-huso', label: 'Huso mitótico', html: '<p>El checkpoint del huso evita separar cromátidas antes de que los cromosomas estén correctamente unidos.</p>' },
      { id: 'i-motor', label: 'Impulsores y frenos', html: '<p>Ciclinas–CDK impulsan el avance; RB, CKI y p53 pueden frenarlo; APC/C coordina eventos de la anafase y salida mitótica.</p>' }
    ]
  },

  {
    id: 'glosario', type: 'glossary', title: '7. Glosario breve',
    html: '<table><thead><tr><th>Término</th><th>Definición</th></tr></thead><tbody>' + GLOSSARY.map(g => '<tr><td>' + g.label + '</td><td>' + g.def + '</td></tr>').join('') + '</tbody></table>'
  },

  {
    id: 'bibliografia', type: 'refs', title: '8. Bibliografía',
    html: '<ul><li>Koliopoulos, M. G., &amp; Alfieri, C. (2022). Cell cycle regulation by complex nanomachines. <em>The FEBS Journal, 289</em>(17), 5100–5120. <a href="https://doi.org/10.1111/febs.16082" target="_blank" rel="noopener">https://doi.org/10.1111/febs.16082</a></li><li>Matthews, H. K., Bertoli, C., &amp; de Bruin, R. A. M. (2022). Cell cycle control in cancer. <em>Nature Reviews Molecular Cell Biology, 23</em>, 74–88. <a href="https://doi.org/10.1038/s41580-021-00404-3" target="_blank" rel="noopener">https://doi.org/10.1038/s41580-021-00404-3</a></li><li>Vermeulen, K., Van Bockstaele, D. R., &amp; Berneman, Z. N. (2003). The cell cycle: A review of regulation, deregulation and therapeutic targets in cancer. <em>Cell Proliferation, 36</em>(3), 131–149. <a href="https://doi.org/10.1046/j.1365-2184.2003.00266.x" target="_blank" rel="noopener">https://doi.org/10.1046/j.1365-2184.2003.00266.x</a></li><li>Diapositivas de la clase.</li></ul>'
  }
];

// Color de fase por subtema (se usa en botón activo y borde del panel).
(function () {
  const C = { g1: '#7c3aed', s: '#955d07', g2: '#c2410c', m: '#0369a1', g0: '#6d6a9c' };
  const paint = (slideId, fn) => SLIDES.find(s => s.id === slideId).subtopics.forEach(t => { const c = fn(t.id); if (c) t.color = c; });
  paint('interfase', id => C[id]);
  paint('fase-m', () => C.m);
  paint('concepto', id => ({ 'fase-m': C.m, g0: C.g0, 'estado-g0': C.g0 })[id]);
})();
