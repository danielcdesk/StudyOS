# StudyOS para Android

Este projeto gera `../builds/Android/StudyOS-Android.apk`. A interface de `../public` vai embutida no APK (`webDir`), então o app funciona offline e não depende de site externo, `localhost`, Python ou `iniciar.bat`. Os dados continuam locais neste Android e não são sincronizados automaticamente com o Windows.

Novas versões da interface exigem gerar e instalar um novo APK assinado com a mesma chave. O APK gerado pelo fluxo abaixo usa a chave de depuração do Android e é para instalação pessoal; não é uma versão de publicação na Play Store.

## Compilar

Instale JDK 17 ou superior e Android SDK Platform 36. O Gradle instala as ferramentas de build necessárias. No PowerShell, rode `cap add android` uma única vez; depois, para atualizar o APK:

```powershell
npm install
npm exec cap add android
npm run sync
npm run build:apk
```

O APK aparece em `../builds/Android/StudyOS-Android.apk` com o ícone oficial do StudyOS. Para uma distribuição própria com atualizações nativas futuras ou publicação na Play Store, configure e preserve uma chave de assinatura de produção.
