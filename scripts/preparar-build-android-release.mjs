import fs from 'node:fs';
import path from 'node:path';

const SEMVER_REGEX = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const POSITIVE_INT_REGEX = /^[1-9]\d*$/;
const SIGNING_MARKER = '// PGPLAY_RELEASE_SIGNING';

const SIGNING_SNIPPET = `
${SIGNING_MARKER}
android {
    signingConfigs {
        release {
            def keystorePath = System.getenv("ANDROID_KEYSTORE_PATH")
            def keystorePassword = System.getenv("ANDROID_KEYSTORE_PASSWORD")
            def releaseKeyAlias = System.getenv("ANDROID_KEY_ALIAS")
            def releaseKeyPassword = System.getenv("ANDROID_KEY_PASSWORD")
            if (!keystorePath || !keystorePassword || !releaseKeyAlias || !releaseKeyPassword) {
                throw new GradleException("Segredos de assinatura Android ausentes no ambiente de build.")
            }
            storeFile file(keystorePath)
            storePassword keystorePassword
            keyAlias releaseKeyAlias
            keyPassword releaseKeyPassword
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
        }
    }
}
`;

function parseArgs(argv) {
  const args = {
    mode: null,
    root: process.cwd(),
    versionCode: undefined,
    versionName: undefined,
    runNumber: undefined,
    gitRef: undefined,
    githubOutput: undefined,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--before-prebuild' || token === '--after-prebuild') {
      args.mode = token;
      continue;
    }
    if (token === '--root' && argv[i + 1]) {
      args.root = path.resolve(argv[i + 1]);
      i += 1;
      continue;
    }
    if (token === '--version-code' && argv[i + 1] !== undefined) {
      args.versionCode = argv[i + 1];
      i += 1;
      continue;
    }
    if (token === '--version-name' && argv[i + 1] !== undefined) {
      args.versionName = argv[i + 1];
      i += 1;
      continue;
    }
    if (token === '--run-number' && argv[i + 1] !== undefined) {
      args.runNumber = argv[i + 1];
      i += 1;
      continue;
    }
    if (token === '--git-ref' && argv[i + 1] !== undefined) {
      args.gitRef = argv[i + 1];
      i += 1;
      continue;
    }
    if (token === '--github-output' && argv[i + 1] !== undefined) {
      args.githubOutput = argv[i + 1];
      i += 1;
      continue;
    }
    throw new Error(`Argumento inválido ou incompleto: ${token}`);
  }

  if (!args.mode) {
    throw new Error('Informe --before-prebuild ou --after-prebuild.');
  }

  return args;
}

function nonEmpty(value) {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function runBeforePrebuild(args) {
  const appJsonPath = path.join(args.root, 'app.json');
  if (!fs.existsSync(appJsonPath)) {
    throw new Error(`Arquivo app.json não encontrado em: ${appJsonPath}`);
  }

  const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
  if (!appJson.expo || typeof appJson.expo !== 'object') {
    throw new Error('Estrutura inválida em app.json: campo "expo" ausente.');
  }

  // Ordem: informado no disparo manual -> app.json -> número da execução.
  // O app.json vem antes do run_number porque a Play já recebeu versionCodes
  // que o contador do workflow ainda não alcançou (issue #258).
  const appJsonVersionCode = appJson.expo.android?.versionCode;
  const rawVersionCode =
    nonEmpty(args.versionCode) ??
    nonEmpty(process.env.INPUT_VERSION_CODE) ??
    (appJsonVersionCode === undefined || appJsonVersionCode === null
      ? undefined
      : nonEmpty(String(appJsonVersionCode))) ??
    nonEmpty(args.runNumber) ??
    nonEmpty(process.env.GITHUB_RUN_NUMBER);

  if (!rawVersionCode || !POSITIVE_INT_REGEX.test(rawVersionCode)) {
    throw new Error(
      `versionCode inválido ("${rawVersionCode ?? ''}"). Informe um número inteiro positivo (>= 1).`
    );
  }

  const gitRef = nonEmpty(args.gitRef) ?? nonEmpty(process.env.GITHUB_REF);
  const tagVersion =
    gitRef && gitRef.startsWith('refs/tags/v')
      ? gitRef.slice('refs/tags/v'.length)
      : undefined;

  const versionName =
    nonEmpty(args.versionName) ??
    nonEmpty(process.env.INPUT_VERSION_NAME) ??
    tagVersion ??
    nonEmpty(appJson.expo.version);

  if (!versionName || !SEMVER_REGEX.test(versionName)) {
    throw new Error(
      `versionName inválido ("${versionName ?? ''}"). Use formato semver como 1.0.0 ou 1.2.0-rc.1.`
    );
  }

  const versionCode = Number(rawVersionCode);
  appJson.expo.version = versionName;
  appJson.expo.android = {
    ...(appJson.expo.android ?? {}),
    versionCode,
  };

  fs.writeFileSync(appJsonPath, `${JSON.stringify(appJson, null, 2)}\n`, 'utf8');

  const githubOutputPath =
    nonEmpty(args.githubOutput) ?? nonEmpty(process.env.GITHUB_OUTPUT);
  if (githubOutputPath) {
    fs.appendFileSync(
      githubOutputPath,
      `version_name=${versionName}\nversion_code=${versionCode}\n`,
      'utf8'
    );
  }

  console.log(
    `[android-release] app.json preparado: versionName=${versionName}, versionCode=${versionCode}`
  );
}

function runAfterPrebuild(args) {
  const buildGradlePath = path.join(args.root, 'android', 'app', 'build.gradle');
  if (!fs.existsSync(buildGradlePath)) {
    throw new Error(
      `Arquivo android/app/build.gradle não encontrado em: ${buildGradlePath}`
    );
  }

  const current = fs.readFileSync(buildGradlePath, 'utf8');
  if (current.includes(SIGNING_MARKER)) {
    console.log(
      '[android-release] Assinatura de release já configurada em android/app/build.gradle.'
    );
    return;
  }

  const separator = current.endsWith('\n') ? '' : '\n';
  fs.writeFileSync(
    buildGradlePath,
    `${current}${separator}${SIGNING_SNIPPET}`,
    'utf8'
  );
  console.log(
    '[android-release] Bloco de assinatura de release adicionado em android/app/build.gradle.'
  );
}

try {
  const args = parseArgs(process.argv.slice(2));
  if (args.mode === '--before-prebuild') {
    runBeforePrebuild(args);
  } else {
    runAfterPrebuild(args);
  }
} catch (err) {
  console.error(
    `[android-release] Erro: ${err instanceof Error ? err.message : String(err)}`
  );
  process.exit(1);
}
