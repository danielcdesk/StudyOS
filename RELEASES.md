# Releases do StudyOS

## v1.2.0 — Matérias direto do edital

- **Importar do edital**: escolha o PDF e o StudyOS encontra as matérias e os assuntos do seu cargo, sem internet. A lista pode ser revisada e editada antes de salvar em uma prova nova ou existente.
- Também aceita o trecho do conteúdo programático colado como texto, e exporta o resultado em JSON.
- Conferido com nove editais de Cebraspe, FGV, FCC, Vunesp, Cesgranrio e Idecan. PDFs escaneados não são lidos.
- A importação por JSON continua disponível, recolhida logo abaixo, e passou a aceitar assuntos de até 180 caracteres (antes eram cortados em 120).

## v1.1.0 — App independente e offline

### Mudanças

- Windows e Android não dependem mais do endereço `chatgpt.site`: a interface vai embutida no app e funciona sem internet.
- Windows: dados em `%APPDATA%\StudyOS\studyos-data.json`, com gravação atômica, cópia `.bak`, backups diários (14 dias) e recuperação automática se o arquivo for corrompido.
- Content-Security-Policy, instância única do app e links externos abertos no navegador padrão.
- Interface redesenhada: superfícies lisas, novo acento verde-água (as outras paletas continuam disponíveis), títulos e textos que descrevem cada tela. Todos os gráficos foram mantidos.
- Instalador com escolha de pasta e atalhos na Área de Trabalho e no Menu Iniciar; desinstalar preserva os dados.

### Correções

- Datas dos gráficos e dos campos apareciam no formato americano (mês/dia).
- Com a opção "reduzir movimento" do Windows, as linhas do gráfico de desempenho não apareciam.
- Notas dos simulados ficavam ilegíveis (verde sobre verde) e "Nenhuma prova encontrada" aparecia mesmo com provas cadastradas.
- Tons suaves continuavam lilás em qualquer paleta de cores.
- Seletores com nomes de matérias, assuntos ou provas contendo HTML podiam executar código (XSS no seletor inteligente).
- Botões de estrutura de matérias e tipos de prova ainda chamavam `prompt()` nativo antes do diálogo moderno (no app desktop, `prompt()` não funciona).
- Falhas ao salvar eram ignoradas em silêncio; agora o app avisa e sugere exportar um backup.
- A auditoria automática quebrava em clones novos por depender de `data/studyos.json` (dados pessoais fora do Git).

## v1.0.0 — Public beta

Versão de teste pública do StudyOS, publicada com apoio de inteligência artificial (IA), revisão humana e testes locais.

### Incluído

- Aplicativo Windows em formato instalador e portátil.
- Projeto Android com Capacitor, ícone próprio e pipeline de APK.
- SQLite local com preservação dos dados do usuário durante atualizações.
- Temas, onboarding personalizável e interface otimizada para uso leve.
- Auditoria automatizada da interface e verificação de sintaxe.

### Artefatos

Os arquivos de teste ficam anexados na página de [Releases](https://github.com/danielcdesk/StudyOS/releases). O APK permanece experimental enquanto o ambiente de build Android não estiver disponível com JDK 17+.

> Faça backup dos seus estudos antes de trocar de dispositivo. Este projeto não deve ser usado como única fonte para decisões acadêmicas importantes.
