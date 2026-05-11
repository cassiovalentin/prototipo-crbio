import { FormEvent, useMemo, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";

type MenuItem = {
  label: string;
  path: string;
  children?: MenuItem[];
};

type Service = {
  title: string;
  path: string;
  description: string;
  kind: "Profissional" | "Empresa" | "Guia" | "Geral";
};

const professionalServices = [
  "Anuidade",
  "Registro",
  "Atualização Cadastral",
  "Transferência de Registro",
  "Termo de Reciprocidade",
  "Reativação de Registro",
  "Alteração de Registro Provisório para Definitivo",
  "Licença e Prorrogação",
  "Cancelamento",
  "Complementação de carga horária",
  "2ª Via de Documento",
  "ART",
  "Título de Especialidade Profissional",
  "Desconto da Anuidade",
  "Boletos",
  "Taxas e Emolumentos",
];

const companyServices = [
  "Inscrição",
  "Renovação de TRT",
  "Cancelamento",
  "Inserção de Área no TRT",
  "Atualização Cadastral",
  "Averbação de Atestado de Capacidade Técnica",
  "Requerimento de PJ",
  "Certidões",
  "Área de Atuação",
  "Taxas e Anuidade",
  "Resolução CFBio nº 724/2025",
  "TRT X ART",
];

const guideItems = [
  "Guia da Resolução 300/2012",
  "Atualização Cadastral",
  "Guia para baixa da ART",
  "Guia Habilitação de ART Eletrônica",
  "Manual para preenchimento da ART Eletrônica",
  "Guia Gestão Financeira do CRBio-01",
];

const quickServices: Service[] = [
  ["Registro", "/profissional/registro", "Solicitação e acompanhamento do registro profissional.", "Profissional"],
  ["ART", "/profissional/art", "Emissão, baixa e orientações para ART.", "Profissional"],
  ["Atendimento Presencial", "/contato/fale-conosco", "Agendamento para sede e delegacias.", "Geral"],
  ["Anuidade Pessoa física", "/profissional/anuidade", "Valores, boletos e regularização.", "Profissional"],
  ["Anuidade Pessoa jurídica", "/empresas/taxas-e-anuidade", "Taxas e vencimentos de PJ.", "Empresa"],
  ["Negociação de débitos", "/servicos/negociacao-de-debitos", "Consulta e renegociação de pendências.", "Geral"],
  ["Serviços Online", "/servicos", "Central de serviços digitais.", "Geral"],
  ["Transparência e Prestação de Contas", "/comunicacao/transparencia", "Contas, contratos e indicadores.", "Geral"],
  ["Perguntas frequentes", "/servicos/perguntas-frequentes", "Respostas para dúvidas recorrentes.", "Geral"],
].map(([title, path, description, kind]) => ({ title, path, description, kind: kind as Service["kind"] }));

const menuItems: MenuItem[] = [
  { label: "Home", path: "/" },
  {
    label: "Institucional",
    path: "/institucional",
    children: [
      { label: "Missão", path: "/institucional/missao" },
      { label: "História", path: "/institucional/historia" },
      {
        label: "Quem somos",
        path: "/institucional/quem-somos",
        children: ["Diretoria", "Conselheiros", "Delegacias", "Comissões"].map((label) => ({ label, path: `/institucional/quem-somos/${slug(label)}` })),
      },
      {
        label: "Legislação",
        path: "/institucional/legislacao",
        children: ["Leis", "Decretos", "Regimento", "Código de Ética", "Resoluções", "Portarias", "Portarias CFBio", "Instruções"].map((label) => ({
          label,
          path: `/institucional/legislacao/${slug(label)}`,
        })),
      },
      { label: "Profissão", path: "/institucional/profissao" },
      { label: "Competência", path: "/institucional/competencia" },
      {
        label: "Atuação do profissional",
        path: "/institucional/atuacao-do-profissional",
        children: [
          { label: "Áreas de atuação", path: "/institucional/atuacao-do-profissional/areas" },
          { label: "Honorários e Piso Salarial", path: "/institucional/atuacao-do-profissional/honorarios" },
        ],
      },
      { label: "Juramento", path: "/institucional/juramento" },
    ],
  },
  { label: "Profissional", path: "/profissional", children: professionalServices.map((label) => ({ label, path: `/profissional/${slug(label)}` })) },
  { label: "Empresas", path: "/empresas", children: companyServices.map((label) => ({ label, path: `/empresas/${slug(label)}` })) },
  { label: "Fiscalização", path: "/fiscalizacao", children: [{ label: "Fiscalização", path: "/fiscalizacao/fiscalizacao" }, { label: "Denuncie", path: "/fiscalizacao/denuncie" }] },
  { label: "Serviços", path: "/servicos", children: [{ label: "Profissional", path: "/servicos/profissional" }, { label: "Empresas", path: "/servicos/empresas" }, { label: "Guias", path: "/servicos/guias" }] },
  {
    label: "Comunicação",
    path: "/comunicacao",
    children: ["Transparência", "Prestação de Contas", "Licitações", "Editais", "Concursos públicos", "CRBio-01 na mídia", "Biologia em Pauta", "Revista o Biólogo", "Revista BioBrasilis", "Publicações"].map((label) => ({
      label,
      path: `/comunicacao/${slug(label)}`,
    })),
  },
  { label: "Contato", path: "/contato", children: [{ label: "Fale conosco", path: "/contato/fale-conosco" }, { label: "Pesquisa de satisfação", path: "/contato/pesquisa-de-satisfacao" }, { label: "Ouvidoria e LAI", path: "/contato/ouvidoria-lai" }, { label: "DPO", path: "/contato/dpo" }] },
];

const allServices: Service[] = [
  ...professionalServices.map((title) => ({ title, path: `/profissional/${slug(title)}`, description: "Página padronizada para serviço profissional.", kind: "Profissional" as const })),
  ...companyServices.map((title) => ({ title, path: `/empresas/${slug(title)}`, description: "Página padronizada para pessoa jurídica.", kind: "Empresa" as const })),
  ...guideItems.map((title) => ({ title, path: `/servicos/guias/${slug(title)}`, description: "Guia para consulta e download.", kind: "Guia" as const })),
  ...quickServices,
];

function slug(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function titleFromPath(pathname: string) {
  const stack = [...menuItems];
  while (stack.length) {
    const item = stack.shift();
    if (item?.path === pathname) return item.label;
    stack.push(...(item?.children ?? []));
  }
  return pathname.split("/").filter(Boolean).pop()?.replace(/-/g, " ") ?? "Página";
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [contrast, setContrast] = useState(false);
  const [fontScale, setFontScale] = useState(1);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  function search(event: FormEvent) {
    event.preventDefault();
    if (query.trim()) navigate(`/buscar?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <div className="app" data-contrast={contrast ? "high" : "normal"} style={{ "--font-scale": fontScale } as React.CSSProperties}>
      <a className="skip" href="#conteudo">Ir para o conteúdo</a>
      <header className="header">
        <div className="utility">
          <span>CRBio-01 | Conselho Regional de Biologia - 1ª Região</span>
          <div className="social"><a>Facebook</a><a>Instagram</a><a>YouTube</a><a>Twitter</a></div>
        </div>
        <div className="masthead">
          <Link className="brand" to="/">
            <img className="brandLogo" src="/logo.png" alt="CRBio-01 Conselho Regional de Biologia" />
          </Link>
          <form className="search" onSubmit={search} role="search">
            <label className="sr" htmlFor="search">Pesquisar em todo o site</label>
            <input id="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Pesquisar no site" />
            <button>Buscar</button>
          </form>
          <div className="a11y" role="toolbar" aria-label="Acessibilidade">
            <button onClick={() => setFontScale((current) => Math.max(0.9, current - 0.1))}>A-</button>
            <button onClick={() => setFontScale(1)}>A</button>
            <button onClick={() => setFontScale((current) => Math.min(1.3, current + 0.1))}>A+</button>
            <button onClick={() => setContrast((current) => !current)}>Contraste</button>
          </div>
          <button className="menuToggle" onClick={() => setMenuOpen((current) => !current)} aria-expanded={menuOpen}>Menu</button>
        </div>
        <nav className={`menu ${menuOpen ? "open" : ""}`} aria-label="Menu principal">
          {menuItems.map((item) => <MenuNode key={item.path} item={item} onNavigate={() => setMenuOpen(false)} />)}
        </nav>
        <QuickAccess />
      </header>
      <main id="conteudo">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/servicos/profissional" element={<Services title="Serviços para profissionais" items={professionalServices} base="/profissional" />} />
          <Route path="/servicos/empresas" element={<Services title="Serviços para empresas" items={companyServices} base="/empresas" />} />
          <Route path="/servicos/guias" element={<Services title="Guias" items={guideItems} base="/servicos/guias" />} />
          <Route path="/fiscalizacao/denuncie" element={<Complaint />} />
          <Route path="/buscar" element={<SearchResults />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/app/dashboard" element={<Navigate to="/admin" replace />} />
          <Route path="*" element={<GenericPage />} />
        </Routes>
      </main>
      <Footer />
      <CookiePopup />
      <div className="vlibras">VLibras</div>
    </div>
  );
}

function MenuNode({ item, onNavigate }: { item: MenuItem; onNavigate: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="menuNode" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <span className="menuLine">
        <Link to={item.path} onClick={onNavigate}>{item.label}</Link>
        {item.children ? <button onClick={() => setOpen((current) => !current)} aria-label={`Abrir ${item.label}`}><span className="sr">Abrir submenu</span></button> : null}
      </span>
      {item.children ? <div className={`submenu ${open ? "show" : ""}`}>{item.children.map((child) => <MenuNode key={child.path} item={child} onNavigate={onNavigate} />)}</div> : null}
    </div>
  );
}

function QuickAccess() {
  return (
    <nav className="quickAccess" aria-label="Menu de acesso rapido">
      {quickServices.map((service) => (
        <Link key={`${service.kind}-${service.title}`} to={service.path}>
          <span>{service.title}</span>
        </Link>
      ))}
    </nav>
  );
}

function Home() {
  return (
    <>
      <section className="hero">
        <div>
          <span className="eyebrow">Portal institucional reestruturado</span>
          <h1>CRBio-01</h1>
          <p>Frontend responsivo para serviços, fiscalização, comunicação, transparência, acessibilidade e gestão de conteúdo.</p>
          <div className="actions"><Link to="/servicos">Acessar serviços</Link><Link to="/comunicacao/transparencia">Transparência</Link></div>
        </div>
        <aside><strong>Transparência Pública</strong><p>Área com prestação de contas, licitações, contratos, concursos e indicadores.</p></aside>
      </section>
      <section className="split">
        <Panel title="Avisos urgentes" kicker="Urgente">
          <ul><li>Prazo de anuidade 2026 disponível para consulta.</li><li>Atendimento presencial mediante agendamento.</li><li>Atualização cadastral para comunicações oficiais.</li></ul>
        </Panel>
        <Panel title="Revista O Biólogo" kicker="Edição atual"><div className="magazine">O Biólogo</div><p>Espaço para capa, chamada editorial e arquivo da edição vigente.</p></Panel>
      </section>
      <Section title="Notícias" kicker="Comunicação">
        <div className="news">
          {["CRBio-01 amplia serviços digitais", "Portal da Transparência recebe novo painel", "Agenda de cursos integrada"].map((title) => <article key={title}><span>10 maio 2026</span><h3>{title}</h3><p>Publicação com título, texto e upload de arquivo no gerenciador.</p></article>)}
        </div>
      </Section>
      <section className="split">
        <Panel title="Eventos e cursos" kicker="Agenda"><div className="events">{["18 MAI - Curso de ART Eletrônica", "24 MAI - Encontro de fiscais", "05 JUN - Webinar áreas de atuação"].map((event) => <strong key={event}>{event}</strong>)}</div></Panel>
        <Panel title="Newsletter" kicker="Informativos"><form className="newsletter"><input type="email" placeholder="nome@exemplo.com" required /><button>Inscrever</button></form></Panel>
      </section>
    </>
  );
}

function Section({ title, kicker, children }: { title: string; kicker: string; children: React.ReactNode }) {
  return <section className="section"><HeaderBlock title={title} kicker={kicker} />{children}</section>;
}

function HeaderBlock({ title, kicker }: { title: string; kicker: string }) {
  return <div className="blockHead"><span className="eyebrow">{kicker}</span><h2>{title}</h2></div>;
}

function Panel({ title, kicker, children }: { title: string; kicker: string; children: React.ReactNode }) {
  return <article className="panel"><HeaderBlock title={title} kicker={kicker} />{children}</article>;
}

function CardGrid({ services }: { services: Service[] }) {
  return <div className="cards">{services.map((service) => <Link className="card" key={`${service.kind}-${service.title}`} to={service.path}><span>{service.kind}</span><strong>{service.title}</strong><small>{service.description}</small></Link>)}</div>;
}

function Services({ title, items, base }: { title: string; items: string[]; base: string }) {
  return <Page title={title} description="Serviços exibidos em forma de ícones e botões."><div className="cards">{items.map((item) => <Link className="card" key={item} to={`${base}/${slug(item)}`}><span>Serviço</span><strong>{item}</strong><small>Fluxo com documentos, etapas e links editáveis.</small></Link>)}</div></Page>;
}

function GenericPage() {
  const { pathname } = useLocation();
  const title = titleFromPath(pathname);
  const servicePage = pathname.startsWith("/profissional") || pathname.startsWith("/empresas") || pathname.startsWith("/servicos/");
  return <Page title={title} description="Página correspondente ao menu selecionado, pronta para integração com CMS."><div className="content"><article><h2>Conteúdo gerenciável</h2><p>Área para texto, imagens, vídeos, documentos, preview de alteração, SEO e histórico de publicações.</p></article>{servicePage ? <aside><h2>Documentos necessários</h2><ul><li>Requerimento preenchido.</li><li>Documento de identificação.</li><li>Comprovante quando aplicável.</li><li>Observações e links complementares.</li></ul></aside> : <aside><h2>Relacionados</h2><ul><li>Arquivos</li><li>Responsáveis</li><li>Histórico</li></ul></aside>}</div></Page>;
}

function Complaint() {
  return <Page title="Denuncie" description="Formulário público com CAPTCHA demonstrativo."><form className="form"><input placeholder="Nome" /><input type="email" placeholder="E-mail" /><input placeholder="Telefone" /><input placeholder="Local da ocorrência" /><textarea rows={7} placeholder="Descrição da denúncia" /><input type="file" multiple /><label>CAPTCHA: 4 + 2 = <input inputMode="numeric" /></label><button>Enviar denúncia</button></form></Page>;
}

function SearchResults() {
  const query = new URLSearchParams(useLocation().search).get("q")?.toLowerCase() ?? "";
  const results = useMemo(() => allServices.filter((item) => `${item.title} ${item.description}`.toLowerCase().includes(query)), [query]);
  return <Page title="Busca" description={`Resultados para "${query}".`}><CardGrid services={results} /></Page>;
}

function Admin() {
  return <Page title="Painel administrativo" description="Demonstração de gestão de usuários, conteúdos, arquivos, auditoria e analytics."><div className="admin"><Panel title="Analytics" kicker="Dashboard"><div className="metrics"><strong>24.918<span>visitantes</span></strong><strong>68%<span>origem orgânica</span></strong><strong>41%<span>mobile</span></strong></div></Panel><Panel title="Gestão" kicker="CMS"><div className="modules">{["Páginas", "Notícias", "Arquivos", "Eventos", "Licitacões", "Concursos", "Usuários", "Logs", "Vídeos YouTube"].map((item) => <button key={item}>{item}</button>)}</div></Panel><Panel title="Segurança" kicker="OWASP"><ul><li>Senha forte com 10+ caracteres.</li><li>Segundo fator de autenticação.</li><li>Hash de senhas no backend.</li><li>CAPTCHA, CSRF, XSS e SQL Injection mitigados.</li></ul></Panel></div></Page>;
}

function Page({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return <section className="page"><div className="pageHero"><span className="eyebrow">CRBio-01</span><h1>{title}</h1><p>{description}</p></div>{children}</section>;
}

function Footer() {
  return <footer><div>{menuItems.map((item) => <Link key={item.path} to={item.path}>{item.label}</Link>)}</div><div><strong>Contatos</strong><span>Sede SP: (11) 0000-0000</span><span>Delegacia MT: (65) 0000-0000</span><span>Delegacia MS: (67) 0000-0000</span></div><div><strong>Endereços</strong><span>São Paulo - SP</span><span>Cuiabá - MT</span><span>Campo Grande - MS</span></div></footer>;
}

function CookiePopup() {
  const [visible, setVisible] = useState(() => localStorage.getItem("cookies-ok") !== "1");
  if (!visible) return null;
  return <div className="cookies"><p><strong>Privacidade e cookies.</strong> Coleta e tratamento de dados conforme LGPD.</p><button onClick={() => { localStorage.setItem("cookies-ok", "1"); setVisible(false); }}>Aceitar</button></div>;
}

export default function App() {
  return <Header />;
}
