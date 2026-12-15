# ARA 821 · Storyboards

![Demonstração da parede de produção](assets/demo.gif)

<img src="assets/logo.svg" width="96" alt="Logo do ARA 821 — cartões de cena na cortiça com barbante vermelho">

**Cenas desenhadas antes da câmera ligar.**

Ferramenta local e privada para montar o storyboard de um curta, clipe ou
comercial: cada plano ganha um quadro desenhado proceduralmente (silhuetas
na escala do enquadramento, setas do movimento de câmera, regra dos
terços), a folha completa sai em SVG ou HTML, a duração de cada plano é
estimada a partir da ação e do diálogo, e a ordem de filmagem é agrupada
por locação para a equipe deslocar o mínimo possível. TypeScript no
Node 22+ (type stripping nativo), zero dependências, nada sai da máquina.

## O que faz

- **Planos de verdade**: id (`1A`, `2B`…), cena, enquadramento
  (GPG/PG/PM/PA/PP/PPP/DETALHE), movimento de câmera (estática, panorâmica,
  tilt, dolly-in/out, travelling, grua, mão, zoom), locação, ação, diálogo
  e personagens em quadro — com validação que recusa enquadramento ou
  movimento inválido e id duplicado.
- **Quadro procedural por plano**: silhuetas dimensionadas pelo
  enquadramento (um PPP é só o rosto; um GPG é uma figurinha na paisagem),
  horizonte e sol determinísticos a partir do plano, seta vermelha
  tracejada mostrando o movimento da câmera e a grade da regra dos terços.
- **Folha de storyboard exportável** em SVG (para imprimir ou mandar para a
  equipe) ou HTML autônomo, com legenda, locação e duração por plano.
- **Estimativa de duração**: diálogo a 2,5 palavras/s (150 ppm), ação
  descrita a 3 palavras/s, 1 s de respiro por plano, +1,5 s quando há
  trajeto de câmera (grua/dolly/travelling), mínimo de 2 s.
- **Ordem de filmagem por locação**: agrupa os planos por locação mantendo
  a ordem narrativa dentro de cada bloco e conta quantos deslocamentos a
  equipe economiza em relação a filmar na ordem do roteiro.
- **Parede de produção interativa**: cortiça com os cartões de cena presos
  por pregadores e ligados por barbante vermelho na ordem narrativa;
  clicar num cartão abre a ficha, e o formulário prega um plano novo.

## Demonstração

`./bin/ara821 demo` roda offline o curta fictício **“A Última Balsa”**
(8 planos, 4 cenas, 3 locações). Saída conferida:

```text
ARA 821 · Storyboards — demo "A Última Balsa (curta)"
8 planos · 4 cenas · 3 locações · duração estimada 57,0s

Planos (ordem narrativa):
  1A  cena 1  GPG     grua        Cais do rio      6,5s
  1B  cena 1  PM      travelling  Cais do rio      8,7s
  2A  cena 2  PP      estatica    Cabine da balsa  6,4s
  2B  cena 2  PA      panoramica  Cabine da balsa  4,3s
  3A  cena 3  PG      dolly-in    Convés           9,8s
  3B  cena 3  DETALHE estatica    Convés           5,3s
  4A  cena 4  PM      mao         Cais do rio      8,6s
  4B  cena 4  PPP     zoom        Convés           7,4s

Ordem de filmagem (agrupada por locação):
  1. Cais do rio: 1A, 1B, 4A (23,8s)
  2. Cabine da balsa: 2A, 2B (10,7s)
  3. Convés: 3A, 3B, 4B (22,5s)
Deslocamentos: 2 agrupando por locação contra 4 na ordem narrativa.
```

Ou seja: filmando por locação, a equipe muda de lugar **2 vezes** em vez
de 4, e o curta inteiro cabe em **57,0 segundos** estimados.

![Parede de produção com os cartões da demo](assets/print.png)

## Folha de storyboard da demo

Gerada pelo próprio código (`./bin/ara821 grafico`), determinística
byte a byte:

![Folha de storyboard de A Última Balsa](assets/grafico.svg)

## Como rodar

Requer Node 22.18+ (type stripping nativo; sem build, sem `npm install`).

```sh
./bin/ara821 demo                    # demonstração determinística
./bin/ara821 demo --json             # a mesma demo em JSON
./bin/ara821 planos                  # planos da demo + ordem de filmagem
./bin/ara821 planos exemplo/planos.json
./bin/ara821 folha folha.svg         # folha de storyboard (SVG)
./bin/ara821 folha folha.html        # folha de storyboard (HTML)
./bin/ara821 folha --planos meus.json folha.svg
./bin/ara821 grafico                 # imprime assets/grafico.svg
./bin/ara821 serve                   # parede de produção (127.0.0.1:8210)
./bin/ara821 --help
```

### Formato dos seus planos

Um JSON com a lista de planos (veja `exemplo/planos.json`, que é a demo):

```json
{
  "titulo": "Meu curta",
  "planos": [
    { "id": "1A", "cena": 1, "enquadramento": "GPG", "movimento": "grua",
      "locacao": "Cais do rio",
      "acao": "A balsa surge na neblina e encosta no cais vazio",
      "dialogo": "", "personagens": [] }
  ]
}
```

## Interface web — a parede de produção

`./bin/ara821 serve` sobe em <http://127.0.0.1:8210/> (só localhost) uma
parede de cortiça: cada plano é um cartão de papel preso com pregador e
alfinete, ligado aos vizinhos por barbante vermelho na ordem narrativa —
como parede de investigação. Clique num cartão para ver a ficha do plano
(ação, diálogo, personagens) e use o formulário lateral para pregar um
plano novo, que entra na parede com o quadro desenhado na hora.

### API JSON local

| Rota | O que devolve |
| --- | --- |
| `GET /` | a parede de produção (HTML, sem CDN) |
| `GET /api/health` | `{"ok": true, "agente": "ara821-storyboards", "porta": 8210, "planos": 8}` |
| `GET /api/demo` | demo completa: planos com duração, resumo e ordem de filmagem |
| `GET /api/planos` | planos atuais da parede + resumo + quadros SVG |
| `POST /api/planos` | prega um plano novo (JSON no corpo); 400 se inválido/duplicado |
| `GET /api/folha.svg` | folha de storyboard dos planos atuais |

## Testes

```sh
make test    # node --test tests/*.test.ts
make check   # testes + grafico byte a byte + demo
```

Os testes cobrem validação de planos, a fórmula de duração, resumo e
ordem de filmagem da demo (57,0 s; 2 deslocamentos contra 4), o quadro SVG
(terços, seta só com movimento, determinismo), a folha SVG/HTML com escape
de texto, a CLI e o servidor (health, demo, pregar plano, 404/405).

## Privacidade

Tudo roda na sua máquina: sem nuvem, sem conta, sem telemetria, sem CDN e
sem dependências externas — só a biblioteca padrão do Node. O servidor
escuta apenas em `127.0.0.1:8210`. Seus roteiros e planos não saem daqui.

## Licença

MIT — Copyright (c) 2026 allyxzs. Veja [LICENSE](LICENSE).
