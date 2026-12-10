# StudyOS para Windows 11

App desktop em Electron que embute a interface de `../public` e funciona totalmente offline.

## Como funciona

- `main.cjs` serve os arquivos da interface pelo protocolo interno `app://studyos/` (com Content-Security-Policy), abre links externos no navegador padrão e garante uma única instância do app.
- `preload.cjs` expõe à interface apenas `window.studyosNative` (carregar, salvar, abrir a pasta de dados).
- `storage.cjs` grava os dados em `%APPDATA%\StudyOS\studyos-data.json` de forma atômica, mantém `studyos-data.json.bak` e uma cópia diária em `backups\` (14 dias). Se o arquivo principal estiver corrompido, o `.bak` é usado.
- Na primeira abertura sem arquivo de dados, o app reaproveita o que estiver no IndexedDB local (migração) ou cria a base inicial.

## Compilar

Instale o Node.js LTS e execute nesta pasta:

```powershell
npm install
npm test
npm run dist
```

`npm run dist` copia `../public` para `web/` e gera em `../builds/Windows/`:

- `StudyOS-Setup-<versão>-x64.exe`: instalador com atalhos na Área de Trabalho e no Menu Iniciar, e escolha da pasta de instalação.
- `StudyOS-Portable-<versão>-x64.exe`: abre sem instalar.

O executável ainda não é assinado digitalmente; o SmartScreen pode pedir confirmação na primeira execução.
