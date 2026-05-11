const pptxgen = require("pptxgenjs");
const { imageSizingContain } = require("./pptxgenjs_helpers/image");
const {
  warnIfSlideHasOverlaps,
  warnIfSlideElementsOutOfBounds,
} = require("./pptxgenjs_helpers/layout");

const pptx = new pptxgen();
pptx.layout = "LAYOUT_WIDE";
pptx.author = "OpenAI Codex";
pptx.company = "OpenAI";
pptx.subject = "Site Estudante de TI";
pptx.title = "Site Estudante de TI";
pptx.lang = "pt-BR";
pptx.theme = {
  headFontFace: "Verdana",
  bodyFontFace: "Verdana",
  lang: "pt-BR",
};

const colors = {
  navy: "10233F",
  blue: "2F5DEA",
  cyan: "DDF2FF",
  sky: "8FD3FF",
  slate: "5D6B82",
  text: "1D2433",
  soft: "F4F7FB",
  line: "D7DFEA",
  green: "15A06C",
  amber: "E6A93D",
  white: "FFFFFF",
};

const assets = {
  hero: "C:/Users/MCC/Documents/New project/slides-work/docx-unzipped/word/media/image1.png",
  snippet:
    "C:/Users/MCC/Documents/New project/slides-work/docx-unzipped/word/media/image2.png",
};

function addBackground(slide) {
  slide.background = { color: colors.white };
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 13.333,
    h: 0.42,
    line: { color: colors.navy, transparency: 100 },
    fill: { color: colors.navy },
  });
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 6.94,
    w: 13.333,
    h: 0.56,
    line: { color: colors.soft, transparency: 100 },
    fill: { color: colors.soft },
  });
}

function addTitle(slide, title, kicker) {
  slide.addText(kicker, {
    x: 0.6,
    y: 0.58,
    w: 4.8,
    h: 0.3,
    fontFace: "Verdana",
    fontSize: 10,
    bold: true,
    color: colors.blue,
    margin: 0,
    charSpace: 0.5,
  });
  slide.addText(title, {
    x: 0.6,
    y: 0.88,
    w: 7.7,
    h: 0.7,
    fontFace: "Verdana",
    fontSize: 24,
    bold: true,
    color: colors.navy,
    margin: 0,
  });
}

function addFooter(slide, label) {
  slide.addText(label, {
    x: 0.6,
    y: 7.06,
    w: 4.2,
    h: 0.18,
    fontFace: "Verdana",
    fontSize: 8.5,
    color: colors.slate,
    margin: 0,
  });
}

function addCard(slide, opts) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x: opts.x,
    y: opts.y,
    w: opts.w,
    h: opts.h,
    rectRadius: 0.08,
    line: { color: opts.lineColor || colors.line, pt: 1 },
    fill: { color: opts.fillColor || colors.white },
  });
  if (opts.title) {
    slide.addText(opts.title, {
      x: opts.x + 0.22,
      y: opts.y + 0.18,
      w: opts.w - 0.44,
      h: 0.24,
      fontFace: "Verdana",
      fontSize: 13,
      bold: true,
      color: colors.navy,
      margin: 0,
    });
  }
  if (opts.body) {
    slide.addText(opts.body, {
      x: opts.x + 0.22,
      y: opts.y + 0.5,
      w: opts.w - 0.44,
      h: opts.h - 0.68,
      fontFace: "Verdana",
      fontSize: 10.5,
      color: colors.text,
      margin: 0,
      valign: "top",
      breakLine: false,
    });
  }
}

function addBulletList(slide, items, box) {
  const runs = [];
  items.forEach((item, index) => {
    runs.push({
      text: item,
      options: {
        bullet: { indent: 14 },
        breakLine: index < items.length - 1,
      },
    });
  });
  slide.addText(runs, {
    x: box.x,
    y: box.y,
    w: box.w,
    h: box.h,
    fontFace: "Verdana",
    fontSize: 11,
    color: colors.text,
    margin: 0,
    breakLine: false,
    paraSpaceAfterPt: 8,
    valign: "top",
  });
}

function addPill(slide, text, x, y, w, color) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w,
    h: 0.42,
    rectRadius: 0.08,
    line: { color, pt: 1 },
    fill: { color: "FFFFFF" },
  });
  slide.addText(text, {
    x: x + 0.14,
    y: y + 0.09,
    w: w - 0.28,
    h: 0.18,
    fontFace: "Verdana",
    fontSize: 9.5,
    bold: true,
    color,
    margin: 0,
    align: "center",
  });
}

function finalize(slide) {
  warnIfSlideHasOverlaps(slide, pptx);
  warnIfSlideElementsOutOfBounds(slide, pptx);
}

{
  const slide = pptx.addSlide();
  addBackground(slide);

  slide.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 0.8,
    w: 5.3,
    h: 5.78,
    rectRadius: 0.12,
    line: { color: colors.line, pt: 1 },
    fill: { color: colors.soft },
  });
  slide.addText("Site Estudante de TI", {
    x: 0.88,
    y: 1.08,
    w: 4.6,
    h: 0.5,
    fontFace: "Verdana",
    fontSize: 24,
    bold: true,
    color: colors.navy,
    margin: 0,
  });
  slide.addText("Resumo técnico da estrutura atual, acessos principais e fluxo de atualização em hospedagem.", {
    x: 0.88,
    y: 1.72,
    w: 4.25,
    h: 1.05,
    fontFace: "Verdana",
    fontSize: 15,
    color: colors.text,
    margin: 0,
    valign: "top",
  });
  addPill(slide, "Laravel + MySQL", 0.88, 3.15, 1.9, colors.green);
  addPill(slide, "React + Vite", 2.98, 3.15, 1.6, colors.blue);
  addPill(slide, "Deploy manual", 0.88, 3.68, 1.68, colors.amber);
  slide.addText("Baseado no documento operacional fornecido em Word.", {
    x: 0.88,
    y: 5.84,
    w: 3.9,
    h: 0.22,
    fontFace: "Verdana",
    fontSize: 9.5,
    color: colors.slate,
    margin: 0,
  });

  slide.addShape(pptx.ShapeType.roundRect, {
    x: 6.2,
    y: 0.8,
    w: 6.52,
    h: 5.78,
    rectRadius: 0.12,
    line: { color: colors.line, pt: 1 },
    fill: { color: colors.white },
  });
  slide.addImage({
    path: assets.hero,
    ...imageSizingContain(assets.hero, 6.42, 1.02, 6.08, 5.34),
  });

  addFooter(slide, "Visão geral");
  finalize(slide);
}

{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "Arquitetura da solução", "PANORAMA");

  addCard(slide, {
    x: 0.62,
    y: 1.6,
    w: 3.95,
    h: 2.2,
    fillColor: "EFF8F3",
    lineColor: "BFE6D1",
    title: "Backend",
    body: "Laravel\nMySQL\nHospedado na raiz do ambiente\nArquivo .env concentra as configurações do banco de dados.",
  });
  addCard(slide, {
    x: 4.69,
    y: 1.6,
    w: 3.95,
    h: 2.2,
    fillColor: "EEF3FF",
    lineColor: "C8D7FF",
    title: "Frontend",
    body: "React + Vite\nArtefatos gerados no build do frontend.\nEntrega final copiada para public.html/assets na hospedagem.",
  });
  addCard(slide, {
    x: 8.76,
    y: 1.6,
    w: 3.95,
    h: 2.2,
    fillColor: "FFF7EA",
    lineColor: "F2D8A0",
    title: "Publicação",
    body: "Atualização manual dos arquivos estáticos.\nReferência dos nomes finais também precisa ser refletida em spa.blade.php.",
  });

  slide.addShape(pptx.ShapeType.line, {
    x: 4.18,
    y: 2.7,
    w: 0.52,
    h: 0,
    line: { color: colors.sky, pt: 2.5, beginArrowType: "none", endArrowType: "triangle" },
  });
  slide.addShape(pptx.ShapeType.line, {
    x: 8.25,
    y: 2.7,
    w: 0.52,
    h: 0,
    line: { color: colors.sky, pt: 2.5, beginArrowType: "none", endArrowType: "triangle" },
  });

  addCard(slide, {
    x: 0.62,
    y: 4.2,
    w: 12.1,
    h: 1.95,
    fillColor: colors.soft,
    lineColor: colors.line,
    title: "Leitura prática",
    body: "A operação atual separa claramente aplicação e camada estática: o backend serve a estrutura Laravel, enquanto o frontend depende de build manual e sincronização de nomes de arquivos na view do backend.",
  });

  addFooter(slide, "Arquitetura");
  finalize(slide);
}

{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "Acessos e endpoints", "OPERAÇÃO");

  addCard(slide, {
    x: 0.62,
    y: 1.62,
    w: 5.4,
    h: 4.95,
    fillColor: colors.soft,
    lineColor: colors.line,
    title: "Rotas principais",
    body: "",
  });
  addBulletList(
    slide,
    [
      "Login: https://www.estudantedeti.com.br/app/login",
      "Cadastro: https://www.estudantedeti.com.br/app/register",
      "Dashboard: https://www.estudantedeti.com.br/app/dashboard",
    ],
    { x: 0.92, y: 2.16, w: 4.78, h: 2.2 }
  );
  slide.addText("Esses endpoints representam o fluxo essencial de entrada, criação de conta e acesso à área autenticada.", {
    x: 0.92,
    y: 4.92,
    w: 4.5,
    h: 0.9,
    fontFace: "Verdana",
    fontSize: 10.5,
    color: colors.text,
    margin: 0,
    valign: "top",
  });

  addCard(slide, {
    x: 6.3,
    y: 1.62,
    w: 6.42,
    h: 2.2,
    fillColor: "EEF3FF",
    lineColor: "C8D7FF",
    title: "Ponto de atenção",
    body: "Como os caminhos já estão definidos na hospedagem, qualquer revisão de autenticação, navegação ou base URL precisa manter compatibilidade com essas rotas públicas.",
  });
  addCard(slide, {
    x: 6.3,
    y: 4.02,
    w: 6.42,
    h: 2.55,
    fillColor: "EFF8F3",
    lineColor: "BFE6D1",
    title: "Checklist rápido",
    body: "1. Confirmar backend Laravel ativo.\n2. Validar variáveis do .env.\n3. Testar login, cadastro e dashboard após cada publicação.\n4. Verificar se a view SPA aponta para os assets vigentes.",
  });

  addFooter(slide, "Endpoints");
  finalize(slide);
}

{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "Estrutura na hospedagem", "MAPA DE ARQUIVOS");

  addCard(slide, {
    x: 0.62,
    y: 1.6,
    w: 3.8,
    h: 4.2,
    fillColor: "EFF8F3",
    lineColor: "BFE6D1",
    title: ".env",
    body: "Arquivo responsável pelas configurações do banco de dados e demais parâmetros sensíveis do backend.",
  });
  addCard(slide, {
    x: 4.76,
    y: 1.6,
    w: 3.8,
    h: 4.2,
    fillColor: "EEF3FF",
    lineColor: "C8D7FF",
    title: "public.html/assets",
    body: "Destino final dos arquivos gerados pelo build do frontend. Os bundles novos precisam substituir os artefatos publicados anteriormente.",
  });
  addCard(slide, {
    x: 8.9,
    y: 1.6,
    w: 3.82,
    h: 4.2,
    fillColor: "FFF7EA",
    lineColor: "F2D8A0",
    title: "resources/views/spa.blade.php",
    body: "A view do backend deve referenciar explicitamente os nomes corretos dos arquivos JS e CSS produzidos no build do frontend.",
  });

  slide.addText("Resumo operacional", {
    x: 0.86,
    y: 6.0,
    w: 2.1,
    h: 0.2,
    fontFace: "Verdana",
    fontSize: 9.5,
    bold: true,
    color: colors.blue,
    margin: 0,
  });
  slide.addText("A atualização não termina no build: ela só está completa quando os assets foram publicados e a referência da SPA foi alinhada com os nomes finais.", {
    x: 0.86,
    y: 6.24,
    w: 11.1,
    h: 0.32,
    fontFace: "Verdana",
    fontSize: 9.7,
    color: colors.text,
    margin: 0,
  });

  addFooter(slide, "Hospedagem");
  finalize(slide);
}

{
  const slide = pptx.addSlide();
  addBackground(slide);
  addTitle(slide, "Fluxo de atualização do frontend", "DEPLOY");

  addCard(slide, {
    x: 0.62,
    y: 1.58,
    w: 6.1,
    h: 5.0,
    fillColor: colors.soft,
    lineColor: colors.line,
    title: "Passo a passo",
    body: "",
  });
  addBulletList(
    slide,
    [
      "Executar npm run build no projeto frontend.",
      "Copiar os novos arquivos de frontend-vite/dist/assets para a pasta public.html/assets na hospedagem.",
      "Atualizar resources/views/spa.blade.php com os nomes gerados no build para JS e CSS.",
      "Testar novamente as rotas principais após a publicação.",
    ],
    { x: 0.92, y: 2.08, w: 5.52, h: 3.25 }
  );
  slide.addText("Exemplo citado no documento:", {
    x: 0.92,
    y: 5.7,
    w: 2.6,
    h: 0.2,
    fontFace: "Verdana",
    fontSize: 9.5,
    bold: true,
    color: colors.blue,
    margin: 0,
  });
  slide.addText("<script type=\"module\" crossorigin src=\"{{ asset('assets/index-vKAS2_o0.js') }}\"></script>\n<link rel=\"stylesheet\" crossorigin href=\"{{ asset('assets/index-Bx34SW58.css') }}\">", {
    x: 0.92,
    y: 5.98,
    w: 5.3,
    h: 0.42,
    fontFace: "Courier New",
    fontSize: 8.2,
    color: colors.text,
    margin: 0,
    breakLine: false,
  });

  slide.addShape(pptx.ShapeType.roundRect, {
    x: 7.0,
    y: 1.58,
    w: 5.72,
    h: 5.0,
    rectRadius: 0.1,
    line: { color: colors.line, pt: 1 },
    fill: { color: colors.white },
  });
  slide.addText("Referência visual do documento", {
    x: 7.28,
    y: 1.86,
    w: 3.3,
    h: 0.22,
    fontFace: "Verdana",
    fontSize: 11,
    bold: true,
    color: colors.navy,
    margin: 0,
  });
  slide.addImage({
    path: assets.snippet,
    ...imageSizingContain(assets.snippet, 7.22, 2.22, 5.28, 3.95),
  });

  addFooter(slide, "Fluxo de deploy");
  finalize(slide);
}

pptx.writeFile({ fileName: "C:/Users/MCC/Documents/New project/slides-work/site-estudante-ti.pptx" });
