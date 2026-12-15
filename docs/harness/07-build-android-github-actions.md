# 07 · Build Android (.aab) para Google Play Store no GitHub Actions

Este guia documenta como gerar o pacote **Android App Bundle (`.aab`)** assinado diretamente no **GitHub Actions** para envio ao **Google Play Console**, sem versionar a pasta `android/` nem expor keystores no repositório.

---

## 1. Visão Geral do Fluxo

- **Workflow:** [`.github/workflows/android-play-store.yml`](../../.github/workflows/android-play-store.yml)
- **Script auxiliar:** [`scripts/preparar-build-android-release.mjs`](../../scripts/preparar-build-android-release.mjs)

O workflow possui dois jobs:
1. **`validate`**: executa `npm run check` (`arquitetura`, `design-system`, `tsc --noEmit` e `jest`).
2. **`build-aab`** (usa o Environment **`production`**):
   - Decodifica a keystore a partir dos **GitHub Secrets** em `$RUNNER_TEMP` e confere, nesta ordem, Base64, tamanho, formato (JKS/PKCS12), senha da keystore, alias e senha da chave. Cada falha tem uma mensagem própria (veja a seção 5).
   - Atualiza `expo.version` e `expo.android.versionCode` no `app.json` temporário do runner (`--before-prebuild`).
   - Executa `npx expo prebuild --platform android --clean --no-install`.
   - Injeta a configuração de assinatura de release em `android/app/build.gradle` (`--after-prebuild`).
   - Compila `./gradlew bundleRelease --no-daemon`.
   - Valida a assinatura com `jarsigner -verify` e exige que a impressão digital SHA-256 do certificado do `.aab` seja a mesma da keystore de produção (o que também barra o `Android Debug`). Não usamos `-strict` porque ele reprova certificados autoassinados, que é o caso normal das chaves de upload da Play Store.
   - Publica o `.aab` e o `.aab.sha256` como **Artifact** (30 dias) e, em disparos por tag `v*`, anexa na **GitHub Release**.
   - Remove a keystore temporária com `if: always()`.

---

## 2. Secrets e Variables Obrigatórios

Como o repositório é **público**, configure os segredos dentro do **Environment `production`** (`Settings → Environments → production → Environment secrets`):

| Secret | Obrigatório | Descrição |
| :--- | :---: | :--- |
| `ANDROID_KEYSTORE_BASE64` | Sim | Conteúdo do arquivo `.jks` ou `.keystore` codificado em Base64 (sem quebras de linha). |
| `ANDROID_KEYSTORE_PASSWORD` | Sim | Senha da keystore (`storePassword`). |
| `ANDROID_KEY_ALIAS` | Sim | Alias da chave de assinatura (`keyAlias`). |
| `ANDROID_KEY_PASSWORD` | Sim | Senha da chave (`keyPassword`). |

> **Recomendação de segurança:** Em `Settings → Environments → production`, restrinja **Deployment branches and tags** para aceitar apenas `main`, `develop` e tags `v*` (e, se desejar, ative **Required reviewers**). O workflow nunca dispara em `pull_request`.

### Variables opcionais (`Settings → Environments → production → Environment variables`)

| Variable | Padrão no workflow |
| :--- | :--- |
| `EXPO_PUBLIC_CLOUDFLARE_MULTIPLAYER_URL` | `https://pg-play-realtime-signaling.douglasleone09.workers.dev` |
| `EXPO_PUBLIC_CLOUDFLARE_SIGNALING_URL` | Mesmo valor de `EXPO_PUBLIC_CLOUDFLARE_MULTIPLAYER_URL` |

---

## 3. Como Gerar o Base64 da Keystore no Windows (PowerShell)

Se você já tem a keystore local (consulte `credentials.json` localmente — **nunca** versione `.jks`, `.keystore` ou `credentials.json`):

```powershell
$bytes = [System.IO.File]::ReadAllBytes("CAMINHO\PARA\SUA-KEYSTORE.jks")
[Convert]::ToBase64String($bytes) | Set-Clipboard
```

O Base64 já vai para a área de transferência em uma única linha, pronto para colar no secret `ANDROID_KEYSTORE_BASE64`.

---

## 4. Como Disparar o Build e Baixar o `.aab`

### Opção A — Disparo manual no GitHub
1. Acesse a aba **Actions** → **Android Play Store — Build AAB**.
2. Clique em **Run workflow**.
3. Opcionalmente informe `version_code` (padrão: `expo.android.versionCode` do `app.json`; sem ele, `github.run_number`) e `version_name` (padrão: `version` do `app.json`).
4. Ao concluir, baixe o arquivo `.aab` na seção **Artifacts** da execução (`pg-play-android-v...-vc...`).

### Opção B — Disparo automático por tag de versão
1. Crie e envie uma tag semver iniciada por `v` (ex.: `git tag v1.0.1 && git push origin v1.0.1`).
2. O workflow usa `1.0.1` como `versionName` e anexa o `.aab` e o `.sha256` diretamente na **GitHub Release** `v1.0.1`.

### versionCode: aumente no `app.json` antes de cada envio
A Play Console recusa um `versionCode` já enviado. O workflow usa, nesta ordem: o `version_code` do disparo manual, o `expo.android.versionCode` do `app.json` e, por último, o `github.run_number`. Antes de criar a tag, aumente o `expo.android.versionCode` no `app.json` para um número maior que o último enviado à Play (veja em **Explorador de pacotes de apps**). O nome do artefato mostra o número usado: `pg-play-android-v<versão>-vc<versionCode>`.

Depois, basta enviar o `.aab` baixado no **Google Play Console** (Teste interno, Teste fechado ou Produção).

---

## 5. Erros do Passo "Validar e decodificar keystore Android"

O `keytool` escreve os erros no **stdout**, por isso o workflow guarda essa saída e mostra as primeiras linhas com os valores dos secrets trocados por `***`. Cada mensagem aponta para um secret:

| Mensagem no log | Causa | O que fazer |
| :--- | :--- | :--- |
| `Secrets obrigatórios vazios ou ausentes` | Secret não cadastrado no Environment `production` ou gravado vazio | Cadastre de novo o secret listado. |
| `ANDROID_KEYSTORE_BASE64 não é um Base64 válido` | Base64 cortado ou com caracteres a mais | Gere de novo (seção 3) e cole a linha inteira. |
| `A keystore decodificada está vazia` / `não é uma keystore JKS nem PKCS12` | O Base64 veio de outro arquivo | Gere o Base64 a partir do `.jks` usado na Play Store. |
| `ANDROID_KEYSTORE_PASSWORD está incorreta` (`Keystore was tampered with, or password was incorrect`) | Senha da keystore errada, ou keystore diferente da que combina com as senhas | Use o campo `keystorePassword` do `credentials.json` da **mesma** keystore. |
| `ANDROID_KEY_ALIAS não existe nesta keystore` (`Alias <***> does not exist`) | Alias errado | Use o campo `keyAlias` do `credentials.json`. |
| `ANDROID_KEY_PASSWORD não abre a chave` (`Cannot recover key`) | Senha da chave errada | Use o campo `keyPassword` do `credentials.json`. |

Se o log mostrar o aviso **começa ou termina com espaço ou quebra de linha** ou **está entre aspas**, o valor foi colado com sobras: cadastre de novo só o conteúdo, sem aspas.

Quando tudo passa, o log mostra a impressão digital **SHA-256 do certificado de upload**. Ela é pública e deve ser igual à que aparece no Play Console em **Integridade do app → Assinatura de apps → Certificado da chave de upload**.
