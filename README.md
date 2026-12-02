# City Guardian (web)

Player web do jogo **City Guardian**, rodando o JAR Java no navegador via [CheerpJ](https://cheerpj.com/), com ranking global **top 5** (apelido + pontuação).

## Requisitos

- Navegador moderno com Web Audio API
- Servidor HTTP (não abra o `index.html` como arquivo)
- Na Vercel: storage **KV** (Redis / Upstash) para o ranking

## Como jogar

1. Digite um **apelido** (1–8 caracteres: letras, números, `_` ou `-`)
2. Confira o **Top 5**
3. Clique em **Clique para jogar** (libera o áudio e inicia o CheerpJ)
4. Ao terminar a partida, a pontuação é enviada automaticamente; se entrar no top 5, o ranking atualiza

No celular (toque como entrada principal) aparecem setas para andar, o botão **Atirar** (segurar faz rajada) e **II** para pausar. No computador continuam teclado e mouse. Para ver esses controles no PC, abra com `?touch=1`.

## Desenvolvimento local

```bash
npm install
npx vercel dev
```

Ou, só o estático (ranking sem API/KV):

```bash
npx --yes serve -l 8080
```

Abra **http://127.0.0.1:8080**.

## Deploy na Vercel + ranking

1. Conecte o repositório e faça o deploy
2. No projeto Vercel: **Marketplace / Storage → Redis (Upstash)** e vincule ao projeto  
   Env esperada: `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`  
   (também aceita o par legado `KV_REST_API_URL` + `KV_REST_API_TOKEN`)
3. Redeploy para a API `/api/scores` passar a gravar o top 5

Sem Redis, o jogo roda normalmente; o GET do ranking volta vazio e o POST responde 503.

### API

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/api/scores` | Lista o top 5 `{ name, score, at }[]` |
| `POST` | `/api/scores` | Body `{ name, score }` — valida nick/score, rate limit por IP, mantém só o melhor por nome e no máximo 5 entradas |

## Estrutura

| Arquivo | Descrição |
|---------|-----------|
| `index.html` | Gate (apelido + top 5), bridge de áudio/score e bootstrap CheerpJ |
| `CityGuardian-v5.jar` | Build do jogo (inclui native `jsSubmitScore`) |
| `api/scores.js` | Serverless GET/POST do ranking |
| `lib/scores.js` | Validação e merge do top 5 |
| `vercel.json` | Headers do JAR |

## Áudio e score (CheerpJ natives)

- Áudio: `jsAudioInit` / `jsAudioWrite` / `jsAudioBufferedFrames`
- Ranking: ao abrir `TelaFim`, o Java chama `jsSubmitScore`; o JS usa o apelido do gate e faz `POST /api/scores`
- Toque: com `cityguardian.touch=true`, o Java lê `jsControles` (setas, tiro e pausa) a cada quadro

## Licença

Projeto pessoal / demonstração do City Guardian na web.
