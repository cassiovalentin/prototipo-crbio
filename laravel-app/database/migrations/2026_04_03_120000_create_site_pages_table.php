<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('site_pages', function (Blueprint $table): void {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('title');
            $table->string('meta_description', 255)->nullable();
            $table->longText('content_html');
            $table->longText('custom_css')->nullable();
            $table->boolean('is_published')->default(true);
            $table->timestamps();
        });

        DB::table('site_pages')->insert([
            [
                'name' => 'Home',
                'slug' => 'home',
                'title' => 'Tecnologia com leitura clara, pratica e atual.',
                'meta_description' => 'Pagina inicial do estudantedeti com introducao editorial e destaques do portal.',
                'content_html' => <<<'HTML'
<section class="cms-home-intro">
  <div class="cms-home-card">
    <span class="cms-pill">Portal editorial</span>
    <h2>Um espaco para organizar estudos, publicar aprendizados e transformar pratica em repertorio tecnico.</h2>
    <p>Use este bloco para apresentar o projeto, destacar um foco atual ou construir uma abertura mais forte para a pagina inicial.</p>
  </div>
  <div class="cms-home-grid">
    <article>
      <h3>Infraestrutura</h3>
      <p>Textos, diagnostico, servidor e base tecnica para o dia a dia.</p>
    </article>
    <article>
      <h3>Desenvolvimento</h3>
      <p>Frontend, boas praticas e ferramentas para construir melhor.</p>
    </article>
    <article>
      <h3>Carreira</h3>
      <p>Reflexoes reais sobre evolucao profissional em tecnologia.</p>
    </article>
  </div>
</section>
HTML,
                'custom_css' => <<<'CSS'
[data-site-page-slug="home"] .cms-home-intro {
  display: grid;
  gap: 20px;
}

[data-site-page-slug="home"] .cms-home-card,
[data-site-page-slug="home"] .cms-home-grid article {
  padding: 24px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 20px 60px rgba(148, 163, 184, 0.12);
}

[data-site-page-slug="home"] .cms-home-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

[data-site-page-slug="home"] .cms-pill {
  display: inline-flex;
  width: fit-content;
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(37, 99, 235, 0.1);
  color: #2563eb;
  font-size: 0.75rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

[data-site-page-slug="home"] h2,
[data-site-page-slug="home"] h3 {
  margin: 0;
  color: #0f172a;
  font-family: Georgia, "Times New Roman", serif;
}

[data-site-page-slug="home"] p {
  margin: 0;
  color: #475569;
  line-height: 1.8;
}

@media (max-width: 900px) {
  [data-site-page-slug="home"] .cms-home-grid {
    grid-template-columns: 1fr;
  }
}
CSS,
                'is_published' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Sobre',
                'slug' => 'sobre',
                'title' => 'Sobre o estudantedeti',
                'meta_description' => 'Conheca a proposta editorial e a trajetoria por tras do portal estudantedeti.',
                'content_html' => <<<'HTML'
<section class="cms-page-stack">
  <div class="cms-hero-card">
    <span class="cms-pill">Sobre o projeto</span>
    <h2>Uma presenca digital para compartilhar estudo, pratica e evolucao em TI.</h2>
    <p>O estudantedeti e o espaco onde a jornada profissional e academica vira conteudo util para quem tambem esta construindo repertorio em tecnologia.</p>
  </div>
  <div class="cms-columns">
    <article>
      <h3>Quem esta por tras</h3>
      <p>Oi, eu sou Cassio Valentin, Analista de TI no CRBio-01, formado em Analise e Desenvolvimento de Sistemas e pos-graduado em Full Stack Developer.</p>
    </article>
    <article>
      <h3>O que voce encontra aqui</h3>
      <p>Artigos, trilhas de estudo, reflexoes de carreira e conteudos que conectam teoria, pratica e evolucao continua em tecnologia.</p>
    </article>
  </div>
</section>
HTML,
                'custom_css' => <<<'CSS'
[data-site-page-slug="sobre"] .cms-page-stack {
  display: grid;
  gap: 22px;
}

[data-site-page-slug="sobre"] .cms-hero-card,
[data-site-page-slug="sobre"] .cms-columns article {
  padding: 28px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 20px 60px rgba(148, 163, 184, 0.12);
}

[data-site-page-slug="sobre"] .cms-columns {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

[data-site-page-slug="sobre"] .cms-pill {
  display: inline-flex;
  width: fit-content;
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(37, 99, 235, 0.1);
  color: #2563eb;
  font-size: 0.75rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

[data-site-page-slug="sobre"] h2,
[data-site-page-slug="sobre"] h3 {
  margin: 0 0 12px;
  color: #0f172a;
  font-family: Georgia, "Times New Roman", serif;
}

[data-site-page-slug="sobre"] p {
  margin: 0;
  color: #475569;
  line-height: 1.8;
}

@media (max-width: 900px) {
  [data-site-page-slug="sobre"] .cms-columns {
    grid-template-columns: 1fr;
  }
}
CSS,
                'is_published' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'YouTube',
                'slug' => 'youtube',
                'title' => 'Playlists do canal estudantedeti',
                'meta_description' => 'Vitrine de playlists e trilhas do canal estudantedeti no YouTube.',
                'content_html' => <<<'HTML'
<section class="cms-youtube-stack">
  <div class="cms-hero-card">
    <span class="cms-pill">YouTube</span>
    <h2>Playlists organizadas por trilha de estudo, carreira e pratica em TI.</h2>
    <p>Edite este HTML livremente para montar a vitrine do canal com embeds, listas, cards e chamadas visuais.</p>
  </div>
  <div class="cms-video-grid">
    <article>
      <iframe src="https://www.youtube.com/embed/HuBOkJdTwqE" title="Windows Server" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
      <h3>Windows Server</h3>
      <p>Administracao, configuracao e fundamentos de servidor.</p>
    </article>
    <article>
      <iframe src="https://www.youtube.com/embed/PqLnku--VTs" title="Concursos Publicos Analista de TI" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
      <h3>Concursos Publicos Analista de TI</h3>
      <p>Carreira publica, trilha de estudo e repertorio para concursos.</p>
    </article>
  </div>
</section>
HTML,
                'custom_css' => <<<'CSS'
[data-site-page-slug="youtube"] .cms-youtube-stack {
  display: grid;
  gap: 22px;
}

[data-site-page-slug="youtube"] .cms-hero-card,
[data-site-page-slug="youtube"] .cms-video-grid article {
  padding: 24px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 20px 60px rgba(148, 163, 184, 0.12);
}

[data-site-page-slug="youtube"] .cms-video-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

[data-site-page-slug="youtube"] iframe {
  width: 100%;
  aspect-ratio: 16 / 9;
  border: 0;
  border-radius: 18px;
  background: #0f172a;
  margin-bottom: 16px;
}

[data-site-page-slug="youtube"] .cms-pill {
  display: inline-flex;
  width: fit-content;
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(37, 99, 235, 0.1);
  color: #2563eb;
  font-size: 0.75rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

[data-site-page-slug="youtube"] h2,
[data-site-page-slug="youtube"] h3 {
  margin: 0 0 12px;
  color: #0f172a;
  font-family: Georgia, "Times New Roman", serif;
}

[data-site-page-slug="youtube"] p {
  margin: 0;
  color: #475569;
  line-height: 1.8;
}

@media (max-width: 900px) {
  [data-site-page-slug="youtube"] .cms-video-grid {
    grid-template-columns: 1fr;
  }
}
CSS,
                'is_published' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('site_pages');
    }
};
