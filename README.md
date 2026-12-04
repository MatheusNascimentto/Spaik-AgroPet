# Spaik AgroPet

Site estático da loja em Capão Bonito. A home reúne o carrossel, o aquário interativo e as dúvidas frequentes. Produtos, Aquarismo, O Spike, Entrega, A loja e Contato têm páginas próprias.

## Prévia local

No terminal, dentro da pasta do projeto, com Node 24:

~~~sh
npm run dev
~~~

Abra http://127.0.0.1:4175/. Rode o comando novamente se alterar os arquivos. Para validar o pacote estático, execute:

~~~sh
npm run build
npm run check
~~~

## Onde editar

| Arquivo ou pasta | Conteúdo |
| --- | --- |
| site.config.json | Contato, endereço, horários, categorias, mídia e domínio |
| index.html | Texto e estrutura da home |
| pages/ | Conteúdo das páginas internas |
| tools/layout.html | Cabeçalho, navegação e rodapé compartilhados |
| tools/faq.html | Exemplos de dúvidas para atualizar com a equipe da loja |
| styles/ | Cores, tipografia, responsividade e tratamento visual das interações |
| scripts/ | Interações do site, incluindo carrossel, Spike, aquário e rodapé |
| assets/brand/ | Logo restaurada em azul e laranja e ícone |
| assets/spike/ | Foto fornecida pelo usuário e ilustrações do Spike usadas no scroll |
| assets/media/ | Imagens e vídeos da abertura, além das fotos ilustrativas por categoria |
| motion/remotion/ | Fonte editável do vídeo de abertura |

A foto da homenagem é do Spike. As fotos da fachada e do interior são do perfil da loja no Google. A imagem do slide de aquarismo e o ambiente do aquário interativo são ilustrativos. A logo foi restaurada a partir da imagem fornecida, com o laranja aplicado às áreas originalmente amarelas. O cupom SPAIK-DEMO é demonstrativo. Confirme as respostas de exemplo com a equipe antes de publicar.

## Vídeo da abertura

A abertura usa a foto real da fachada. Os arquivos de vídeo demonstrativos e as composições continuam disponíveis para uma futura edição com imagens da loja. Os caminhos da fachada e da foto interna estão em site.config.json.

Para editar o loop demonstrativo em Remotion, execute no diretório motion/remotion:

~~~sh
npm ci
npm run studio
npm run render
~~~

As composições HeroDesktop e HeroMobile têm 8 segundos. O render grava os MP4 em assets/media. A exportação de vídeo é independente do build do site.

## Vercel

1. Importe o repositório na Vercel e aponte Root Directory para esta pasta se ele contiver outros projetos.
2. Use Node 24. O vercel.json executa npm run build e publica dist.
3. Confira o Preview. Valide o horário de sábado com a loja e troque os materiais demonstrativos quando receber os originais.
4. Cadastre o domínio em Settings → Domains e use os registros DNS exibidos pela Vercel. Informe o endereço HTTPS em domain no site.config.json para gerar canonical, robots permissivo e sitemap. Com domain vazio, o HTML de prévia usa noindex.
