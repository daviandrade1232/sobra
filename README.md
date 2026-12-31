# Sobra · calculadora de entrega

Calculadora rápida de lucro para quem faz entrega: você digita o **valor da corrida** e a **distância**, e vê na hora quanto sobra depois do combustível (etanol), além do custo total, líquido por km e margem.

Site estático, sem login, sem servidor e sem rastreamento. Os dados ficam salvos só no navegador do aparelho (localStorage).

## O que tem

- **Máscara automática**: digite só os números.
  - Valor: `2345` vira `23,45`.
  - Distância: `145` vira `14,5` (sempre uma casa decimal, `140` vira `14,0`).
- **Cálculo ao vivo**: sobra = valor − (km ÷ consumo × preço do litro) − (km × manutenção).
- **Meu carro**: consumo (km/L), preço do litro e manutenção por km (opcional). Salvos no aparelho.
- **Tema claro e escuro**: botão no canto superior; sem escolha salva, segue o sistema.
- **PWA**: instalável na Tela de Início do iPhone e funciona offline depois do primeiro carregamento.
- **Exemplo**: botão "Testar com um exemplo" preenche 28,60 e 14,0.

Padrões iniciais: 12 km/L, etanol R$ 5,89/L, manutenção R$ 0,00/km.

## Arquivos

```
index.html              página
styles.css              estilos (temas claro e escuro)
app.js                  máscara, cálculo, tema, persistência
manifest.webmanifest    configuração do app instalável
sw.js                   service worker (cache offline)
icons/                  ícones e favicon
```

## Testar no computador

Abra `index.html` com dois cliques. Tudo funciona, exceto instalação/offline (que precisam de HTTPS).

## Publicar (de graça)

Qualquer hospedagem estática serve. Duas opções sem usar terminal:

1. **Netlify Drop** — acesse <https://app.netlify.com/drop> e arraste a pasta `calculadora-entrega` (ou o arquivo `sobra-site.zip`). Em segundos o site ganha um endereço `https://...netlify.app`.
2. **Cloudflare Pages** — <https://pages.cloudflare.com> → *Upload assets* → envie a pasta ou o zip.

Alternativa para quem usa Git: publique a pasta no **GitHub Pages** (Settings → Pages → branch principal, pasta raiz).

Depois de publicado, abra o endereço no **Safari do iPhone** → botão Compartilhar → **Adicionar à Tela de Início**. Ele abre em tela cheia como um app e funciona sem internet.

## Atualizar depois

1. Edite os arquivos.
2. Troque a versão em `sw.js` (`const CACHE = 'sobra-v1.0.1'` → `'sobra-v1.0.2'`) para que quem já instalou receba a nova versão.
3. Envie de novo para a hospedagem.

## Observações

- O nome "Sobra" é provisório: dá para trocar em `index.html` (título, marca), `manifest.webmanifest`, `sw.js` e nos ícones.
- A meta mínima por km foi retirada a pedido: o app mostra só o lucro, sem veredito de "compensa ou não".
- O valor da corrida é digitado manualmente; não há leitura automática do app do Uber.
