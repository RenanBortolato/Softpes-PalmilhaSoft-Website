# Palmilha Soft — Página de vendas (SoftPés)

Página de vendas refeita do zero, com os mesmos elementos da página original
(https://softpes.com/products/palmilha-soft) em um layout mais moderno e com
**ligação direta com o checkout da Yampi**.

## Como abrir

Basta abrir o arquivo **`index.html`** no navegador (duplo clique).
Não precisa instalar nada — é HTML, CSS e JavaScript puros, sem dependências.

Para publicar, envie a pasta inteira para qualquer hospedagem estática
(Hostinger, Vercel, Netlify, GitHub Pages, cPanel, etc.).

```
index.html
LEIA-ME.md
assets/
  css/style.css
  js/app.js
  js/palmilha3d.js        ← modelo 3D interativo
  js/vendor/three.min.js  ← Three.js r128 (local, sem CDN)
  img/          ← 44 imagens (produto, depoimentos, GIFs, selos)
  video/        ← 11 vídeos verticais da loja antiga
```

---

## Integração com a Yampi

O botão **FINALIZAR COMPRA** monta a URL de compra direta da Yampi:

```
https://seguro.ortopes.com.br/r/{TOKEN_DO_SKU}?quantity={QUANTIDADE}
```

O desconto progressivo dos kits (2, 3 e 4 pares) é aplicado **pela própria Yampi**,
por isso os valores da página batem exatamente com os do checkout.

> Testado: `?quantity=4` no SKU G resulta em **R$ 199,87** no checkout — o mesmo
> valor mostrado no kit "4 Pares".

### Onde mexer

Tudo fica no topo do arquivo **`assets/js/app.js`**:

```js
var YAMPI = {
  base: 'https://seguro.ortopes.com.br/r/',
  skus: {
    M: { token: '2B7MK84EKS', label: '( M ) 33-38 - Recortável', short: 'Tam. M (33-38)' },
    G: { token: '1BBBHN7FF4', label: '( G ) 39-44 - Recortável', short: 'Tam. G (39-44)' }
  }
};

var KITS = [
  { qty: 1, name: '1 Par',   price:  97.90, old: 199.90, tag: null,             tagClass: '' },
  { qty: 2, name: '2 Pares', price: 137.88, old: 399.80, tag: 'Mais vendido',   tagClass: 'tag--hot' },
  { qty: 3, name: '3 Pares', price: 179.45, old: 599.70, tag: null,             tagClass: '' },
  { qty: 4, name: '4 Pares', price: 199.87, old: 799.60, tag: 'Maior economia', tagClass: 'tag--eco' }
];
```

* **Trocar preço de um kit** → altere `price` / `old`. A porcentagem de desconto,
  o valor por par e o parcelamento são calculados sozinhos.
* **Trocar o token de um SKU** → Yampi › Produtos › Palmilha Soft › SKU ›
  *Link de compra direta*. Copie só o código final (ex.: `2B7MK84EKS`).
* **Adicionar um kit** (ex.: 5 pares) → acrescente um item no array `KITS`.
* **Kit padrão selecionado** → `var state = { size: 'M', kit: 1 }`
  (`kit` é o índice do array; `1` = "2 Pares").

### Rastreamento de campanha

Parâmetros `utm_*`, `gclid`, `fbclid`, `ttclid`, `sck`, `src` e `ref` que chegarem
na página são repassados automaticamente para o checkout da Yampi — então o
Facebook Ads / Google Ads continua atribuindo a venda corretamente.

---

## O que a página tem

| Seção | Conteúdo |
|---|---|
| Barra superior | 4 avisos rotativos (garantia, prazo, avaliações, segurança) |
| Hero | Galeria com 5 fotos + seletor de tamanho + 4 kits + preço dinâmico + CTA Yampi |
| Faixa animada | Os 4 selos da marca |
| Benefícios | 4 GIFs do produto em uso (carregam só quando aparecem na tela) |
| Palmilha 3D | Modelo interativo que gira 360° com o mouse |
| Mapa da dor | Pé clicável: escolhe a região e aparece o problema associado |
| Para quem é | 4 perfis de cliente |
| Comparativo | Palmilha Soft × palmilha sob medida (refeito em HTML, sem imagem) |
| Como usar | 4 passos com foto (clique = tela cheia) |
| Vídeos | Carrossel infinito com os 11 vídeos da loja antiga |
| Resultados | 4 gráficos circulares animados (92%, 82%, 89%, 87%) |
| Avaliações | Carrossel infinito com 11 depoimentos + 6 depoimentos com avatar |
| Garantia | Selo de 30 dias |
| FAQ | 8 perguntas com as respostas completas da loja |
| Suporte | WhatsApp (19) 99933-9104 e e-mail |
| Rodapé | CNPJ, links, formas de pagamento, redes sociais |
| Fixos | Barra de progresso, barra de compra (mobile), WhatsApp, voltar ao topo |

> **Menu no celular:** o botão de hambúrguer abre uma gaveta com as 7 seções.
> Fecha ao escolher um link, ao tocar fora ou com `Esc`.

---

## Zoom e tela cheia

* **Foto principal do produto** — passar o mouse aplica uma lupa 2,1× que segue o
  cursor. Clicar abre em tela cheia com setas para navegar entre as 5 fotos.
* **Passos, depoimentos e Instagram** — aparece uma lupinha no canto ao passar o
  mouse; clicar abre em tela cheia.
* **Cards com imagem** (benefícios, comparativo, dores) — zoom suave de 9% no hover.
* No lightbox: `←` `→` navegam, `Esc` fecha, clique fora fecha.

## Vídeos

Os 11 vídeos da loja antiga foram baixados para `assets/video/`
(`video-1.mp4` … `video-10.mp4` e `video-principal.mp4`, todos 9:16).

* No desktop, passar o mouse dá **prévia sem som**; clicar abre em tela cheia **com som e controles**.
* No celular **não há autoplay**: são 22 vídeos dentro de um carrossel que nunca
  para, e o autoplay virava um ciclo de play/pause que pesava e gastava bateria.
  A capa com o botão de play já indica a ação.
* Os títulos/legendas de cada vídeo ficam no array `VIDEOS` em `assets/js/app.js` —
  **ajuste os textos** se algum não corresponder ao conteúdo do vídeo.
* Para trocar um vídeo, basta substituir o arquivo `.mp4` na pasta mantendo o nome.

## Palmilha 3D (seção "Gire a Palmilha Soft 360°")

O modelo **não é um arquivo .obj/.glb** — ele é gerado por código em
`assets/js/palmilha3d.js` usando Three.js. Uma seção transversal fechada é
varrida ao longo do comprimento, seguindo o perfil real de uma palmilha:

| Medida | Valor |
|---|---|
| Comprimento | 26 cm |
| Largura no antepé | 8,7 cm (mais larga) |
| Largura na cintura do arco | 5,3 cm (mais estreita) |
| Largura no calcanhar | 6,6 cm |
| Espessura calcanhar / arco / antepé | 0,82 / 0,60 / 0,45 |
| Concha do calcanhar | borda 0,80 acima do centro |
| Apoio do arco | 1,23 no lado interno vs 0,61 no externo |

**Como mexer** (todas as funções ficam no topo do arquivo):

* `halfWidth(t)` — largura ao longo do comprimento (`t` = 0 calcanhar → 1 ponta)
* `thickness(t)` — espessura base
* `heelCup(t)` / `archLift(t)` — altura da concha do calcanhar e do apoio do arco
* `topHeight(t, u)` — face de cima
* `bubbles(t, u)` / `bottomHeight(t, u)` — a **sola encorpada com textura de nuvem**
* Cor e brilho: `MeshStandardMaterial({ color: 0xDCE7F3, roughness: 0.66 })`
* Enquadramento: `camera.position.set(0, 0, 42)` — menor = mais perto

**Sobre a sola:** as bolhas vêm de uma grade (`GT` × `GU` em `bubbles()`) onde
cada célula ganha uma cúpula com posição e raio sorteados por um hash
determinístico — o modelo sai igual toda vez, sem `Math.random`. A amplitude é o
`0.22` em `bottomHeight()` e a espessura base é o `0.30`. O expoente `0.55` em
`Math.pow(-c, 0.55)` mantém a sola quase plana; valores maiores a transformam
numa cúpula e a curvatura esconde as bolhas.

**Iluminação:** usa `ACESFilmicToneMapping` com `toneMappingExposure = 0.72` e
pouca luz difusa (ambient 0.06). Sem isso a soma das luzes passava de 1.0, a
peça saía branca chapada e o relevo desaparecia. A luz `sole` é rasante de
propósito — é o ângulo baixo que revela as bolhas.

**Controles:** arrastar gira 360° (com inércia), botões de pausar/reiniciar e
5 vistas prontas — perspectiva, de cima, de lado, calcanhar e **sola**. A
inclinação vai de `-3.25` a `0.9` rad, o que permite virar a peça de cabeça
para baixo e ver a sola. Se o navegador não tiver WebGL, a foto do produto
aparece no lugar automaticamente.

## Mapa da dor (seção "Cansado de sentir tantas dores?")

Usa a sua imagem `assets/img/pe-dores.png`. Sobre ela há 4 pontos clicáveis; ao
escolher um, o painel ao lado mostra o problema, os sinais mais comuns e como a
palmilha ajuda.

**Sobre o recorte:** a imagem é quadrada (2048×2048) mas o pé ocupa só
`x 28–72%` e `y 3–97%` dela. Por isso a caixa tem a proporção do pé
(`aspect-ratio:44/94`) e a imagem é ampliada (`width:227.27%`) e deslocada
(`left:-63.64%; top:-3.19%`) para mostrar exatamente esse recorte — se você
trocar a imagem por outra com enquadramento diferente, esses 4 valores em
`.pm-img` (no `style.css`) precisam ser recalculados.

| Região no desenho | Problema mostrado |
|---|---|
| Entre os dedos | Neuroma de Morton |
| Base dos dedos | Metatarsalgia |
| Sola / arco | Fascite Plantar |
| Calcanhar | Esporão de Calcâneo |

**Como editar os textos:** tudo fica no objeto `ZONAS` em `assets/js/app.js`
(`zona`, `nome`, `desc`, `sintomas[]` e `ajuda`). Para mudar onde cada região
fica no desenho, ajuste o `cx`/`cy`/`rx`/`ry` da `<ellipse class="pm-hit">`
correspondente no `index.html`.

Detalhes: os pontos pulsam até a primeira escolha (para o usuário perceber que é
clicável), dá para navegar por teclado (Tab + Enter), há botões de atalho abaixo
do pé, e no celular o painel rola sozinho até a tela após a seleção.

## Carrosséis infinitos

> **Não coloque  nas imagens dos carrosséis.** A trilha tem uns
> 6300px de largura e os cards entram em cena por animação CSS. O navegador só
> avalia imagem lazy contra a viewport e **não reavalia por causa de **,
> então tudo que começa fora da tela nunca carregava — os cards deslizavam
> vazios. Isso valia para as avaliações e para a faixa de selos. Nas grades
> normais (passos, Instagram, avatares) o lazy continua e está correto.

As três faixas (selos, vídeos e avaliações) rodam em loop contínuo por CSS: o
conteúdo é duplicado e a faixa desliza exatamente `-50%`, então a emenda nunca
aparece. Pausam ao passar o mouse (ou ao tocar, no celular).

Para mudar a velocidade, altere o `animation-duration` em `style.css`:
`.vids__track` (78s), `.revs__track` (90s) e `.marquee__row` (34s).

---

## Detalhes técnicos

* Sem frameworks, sem build — só abrir e usar.
* Fontes Bricolage Grotesque + Inter (Google Fonts) — as mesmas da loja.
* Todas as imagens são locais (`assets/img/`), nada depende do Shopify.
* Os 4 GIFs pesam ~24 MB somados e só são baixados quando o usuário chega na
  seção de benefícios (`IntersectionObserver`). Se quiser deixar ainda mais
  leve, converta-os para `.mp4`/`.webm` e troque as tags `<img data-src>` por
  `<video autoplay muted loop playsinline>`.
* Dados estruturados (JSON-LD de Produto) já incluídos para o Google.
* Responsivo de 320px até desktop; respeita `prefers-reduced-motion`.
