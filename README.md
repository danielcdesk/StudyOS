# StudyOS

Aplicativo para organizar a preparação para ENEM, vestibulares e concursos. Você registra as questões que resolveu, simulados, redações e aulas; o StudyOS mostra onde a sua nota está sendo perdida e monta um plano semanal a partir disso.

Funciona offline, no Windows e no Android. Os dados ficam no seu computador, sem conta e sem servidor.

![Visão geral do StudyOS](docs/screenshots/dashboard.png)

## O que dá para fazer

- **Registrar questões** por matéria e assunto, informando acertos, chutes, dúvidas e dificuldade. Além da taxa de acerto, o app calcula um *domínio real*: acertos chutados e duvidosos contam menos, e questões difíceis contam mais.
- **Caderno de erros** com os assuntos abaixo da sua nota de corte e as revisões atrasadas.
- **Simulados e provas** com acertos por matéria e comparação com a prova anterior.
- **Redações** no modelo do ENEM, com nota por competência (C1 a C5) e indicação da competência mais fraca.
- **Pomodoro** ligado à matéria e ao assunto estudados; o tempo é registrado sozinho ao fim de cada ciclo.
- **Guia da semana** que escolhe o que estudar primeiro com base em domínio real, quantidade de questões e tempo desde a última prática.
- **Estrutura de matérias** própria, com vários tipos de prova (ENEM, FUVEST, um concurso específico). O StudyOS lê o PDF do edital, separa as matérias e os assuntos do seu cargo e você revisa antes de salvar ([como funciona](docs/importacao-de-materias.md)).
- Tema claro e escuro, seis paletas de cores e exportação/importação de backup em JSON.

## Telas

| | |
|---|---|
| ![Banco de questões: desempenho](docs/screenshots/questions.png) | ![Guia de estudos](docs/screenshots/guide.png) |
| ![Pomodoro](docs/screenshots/study.png) | ![Redações](docs/screenshots/essays.png) |

![Tema escuro](docs/screenshots/dashboard-dark.png)

<sub>Os dados das imagens são fictícios.</sub>

## Instalar

**Windows 10/11:** baixe `StudyOS-Setup-<versão>-x64.exe` na página de [Releases](https://github.com/danielcdesk/StudyOS/releases) e execute. Se preferir não instalar, use `StudyOS-Portable-<versão>-x64.exe`. Se a página ainda não tiver arquivos, gere o instalador [a partir do código](#rodar-a-partir-do-código).

O instalador ainda não tem assinatura digital, então o Windows SmartScreen pode mostrar um aviso na primeira vez. Clique em **Mais informações → Executar assim mesmo**.

**Android:** o APK é gerado a partir deste repositório (veja [Android/README.md](Android/README.md)). Ainda não há versão na Play Store.

## Seus dados

- No Windows, tudo fica em `%APPDATA%\StudyOS\studyos-data.json`. O app guarda a versão anterior em `studyos-data.json.bak` e uma cópia por dia em `backups\` (últimos 14 dias).
- Desinstalar o StudyOS não apaga os seus dados.
- Windows e Android não sincronizam entre si. Para levar os dados de um para o outro, use **Configurações → Dados e backup → Exportar JSON** e importe o arquivo no outro aparelho.
- Nada é enviado para a internet. O app não tem login, análise de uso nem anúncios.

## Rodar a partir do código

Requisitos: Node.js 20 ou mais recente.

```powershell
git clone https://github.com/danielcdesk/StudyOS.git
cd StudyOS\Windows
npm install
npm start          # abre o app em modo de desenvolvimento
npm run dist       # gera instalador e versão portátil em builds\Windows
```

Para rodar todas as verificações (sintaxe, auditoria da interface e testes do armazenamento):

```powershell
powershell -ExecutionPolicy Bypass -File tools\test.ps1
```

Também dá para abrir a interface no navegador com o servidor de desenvolvimento em Python (`python server.py` e depois `http://localhost:8080`). Ele existe só para testes; os aplicativos não usam.

### Organização do repositório

| Pasta | Conteúdo |
|---|---|
| `public/` | A interface (HTML, CSS e JavaScript, sem framework). É a mesma no Windows e no Android. |
| `Windows/` | App desktop em Electron: janela, armazenamento em arquivo e empacotamento. |
| `Android/` | Projeto Capacitor que gera o APK. |
| `tests/` | Auditoria de renderização de todas as telas, inclusive com dados vazios, malformados e maliciosos. |
| `tools/` | Scripts de build e de teste. |

## Limitações conhecidas

- Sem sincronização entre aparelhos.
- O instalador do Windows não é assinado digitalmente.
- Atualizações exigem baixar e instalar a nova versão.
- Interface só em português.

O histórico de versões está em [RELEASES.md](RELEASES.md).

## Licença

Código sob a [licença MIT](LICENSE). Os ícones são do pacote Coolicons, sob CC BY 4.0; veja [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
