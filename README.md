# City Guardian (web)

Player web do jogo **City Guardian**, rodando o JAR Java no navegador via [CheerpJ](https://cheerpj.com/).

## Requisitos

- Navegador moderno com Web Audio API
- Servidor HTTP local (não abra o `index.html` como arquivo)

## Como rodar

Na pasta do projeto:

```bash
npx --yes serve -l 8080
```

Depois abra **http://127.0.0.1:8080** (use `127.0.0.1` / `localhost`, não o IP da rede).

1. Clique em **Clique para jogar** para liberar o áudio do navegador
2. O CheerpJ carrega `CityGuardian-v5.jar` e inicia `jogo.Main`

## Estrutura

| Arquivo | Descrição |
|---------|-----------|
| `index.html` | UI de start, bridge de áudio JS ↔ Java e bootstrap CheerpJ |
| `CityGuardian-v5.jar` | Build atual do jogo |
| `CityGuardian-v3.jar` / `v4.jar` | Builds anteriores |
| `CityGuardian.jar` | Alias do build atual |

## Áudio

O Java chama natives JS (`jsAudioInit`, `jsAudioWrite`, `jsAudioBufferedFrames`) que alimentam um ring buffer estéreo e um `ScriptProcessorNode`, com reamostragem quando o `AudioContext` não está em 44100 Hz.

Fora de localhost o cache do CheerpJ costuma quebrar o áudio — por isso o aviso na tela inicial.

## Licença

Projeto pessoal / demonstração do City Guardian na web.
