/// <reference types="node" />
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SCRIPT = path.join(
  __dirname,
  '..',
  '..',
  'scripts',
  'preparar-build-android-release.mjs'
);
const WORKFLOW = path.join(
  __dirname,
  '..',
  '..',
  '.github',
  'workflows',
  'android-play-store.yml'
);

const tempDirs: string[] = [];

function createTempProject(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pgplay-android-build-'));
  tempDirs.push(root);
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf8');
  }
  return root;
}

function runScript(
  args: string[],
  envOverrides: Record<string, string | undefined> = {}
) {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.INPUT_VERSION_CODE;
  delete env.INPUT_VERSION_NAME;
  delete env.GITHUB_RUN_NUMBER;
  delete env.GITHUB_REF;
  delete env.GITHUB_OUTPUT;

  for (const [key, value] of Object.entries(envOverrides)) {
    if (value === undefined) {
      delete env[key];
    } else {
      env[key] = value;
    }
  }

  const result = spawnSync(process.execPath, [SCRIPT, ...args], {
    encoding: 'utf8',
    env,
  });

  return {
    status: result.status,
    output: `${result.stdout}${result.stderr}`,
  };
}

const SAMPLE_APP_JSON = JSON.stringify(
  {
    expo: {
      name: 'PG PLAY',
      slug: 'pg-play-app',
      version: '1.0.0',
      android: {
        package: 'br.edu.ifpi.pgplay',
      },
    },
  },
  null,
  2
);

const SAMPLE_BUILD_GRADLE = `android {
    namespace "br.edu.ifpi.pgplay"
    defaultConfig {
        applicationId "br.edu.ifpi.pgplay"
        versionCode 1
        versionName "1.0.0"
    }
}
`;

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('scripts/preparar-build-android-release.mjs', () => {
  it('usa GITHUB_RUN_NUMBER, mantém version do app.json e grava GITHUB_OUTPUT', () => {
    const root = createTempProject({
      'app.json': SAMPLE_APP_JSON,
      'github-output.txt': '',
    });
    const outputFile = path.join(root, 'github-output.txt');

    const res = runScript(['--before-prebuild', '--root', root], {
      GITHUB_RUN_NUMBER: '42',
      GITHUB_OUTPUT: outputFile,
    });

    expect(res.status).toBe(0);
    const updated = JSON.parse(
      fs.readFileSync(path.join(root, 'app.json'), 'utf8')
    );
    expect(updated.expo.version).toBe('1.0.0');
    expect(updated.expo.android.versionCode).toBe(42);
    expect(fs.readFileSync(outputFile, 'utf8')).toBe(
      'version_name=1.0.0\nversion_code=42\n'
    );
  });

  it('prioriza INPUT_VERSION_CODE e INPUT_VERSION_NAME sobre run_number e tag', () => {
    const root = createTempProject({
      'app.json': SAMPLE_APP_JSON,
    });

    const res = runScript(['--before-prebuild', '--root', root], {
      INPUT_VERSION_CODE: '108',
      INPUT_VERSION_NAME: '2.1.0-rc.1',
      GITHUB_RUN_NUMBER: '42',
      GITHUB_REF: 'refs/tags/v1.9.0',
    });

    expect(res.status).toBe(0);
    const updated = JSON.parse(
      fs.readFileSync(path.join(root, 'app.json'), 'utf8')
    );
    expect(updated.expo.version).toBe('2.1.0-rc.1');
    expect(updated.expo.android.versionCode).toBe(108);
  });

  it('extrai versionName de tag refs/tags/v* quando não há INPUT_VERSION_NAME', () => {
    const root = createTempProject({
      'app.json': SAMPLE_APP_JSON,
    });

    const res = runScript(['--before-prebuild', '--root', root], {
      GITHUB_RUN_NUMBER: '7',
      GITHUB_REF: 'refs/tags/v1.2.3',
    });

    expect(res.status).toBe(0);
    const updated = JSON.parse(
      fs.readFileSync(path.join(root, 'app.json'), 'utf8')
    );
    expect(updated.expo.version).toBe('1.2.3');
    expect(updated.expo.android.versionCode).toBe(7);
  });

  it.each(['0', '-3', 'abc'])('rejeita versionCode inválido (%s)', (badCode) => {
    const root = createTempProject({
      'app.json': SAMPLE_APP_JSON,
    });

    const res = runScript(['--before-prebuild', '--root', root], {
      INPUT_VERSION_CODE: badCode,
      GITHUB_RUN_NUMBER: '10',
    });

    expect(res.status).toBe(1);
    expect(res.output).toContain('versionCode inválido');
  });

  it('rejeita versionName fora do formato semver', () => {
    const root = createTempProject({
      'app.json': SAMPLE_APP_JSON,
    });

    const res = runScript(['--before-prebuild', '--root', root], {
      INPUT_VERSION_NAME: 'v1.0',
      GITHUB_RUN_NUMBER: '10',
    });

    expect(res.status).toBe(1);
    expect(res.output).toContain('versionName inválido');
  });

  it('injeta assinatura de release no build.gradle de forma idempotente', () => {
    const root = createTempProject({
      'android/app/build.gradle': SAMPLE_BUILD_GRADLE,
    });

    const first = runScript(['--after-prebuild', '--root', root]);
    expect(first.status).toBe(0);

    const afterFirst = fs.readFileSync(
      path.join(root, 'android/app/build.gradle'),
      'utf8'
    );
    expect(afterFirst).toContain('// PGPLAY_RELEASE_SIGNING');
    expect(afterFirst).toContain('System.getenv("ANDROID_KEYSTORE_PATH")');
    expect(afterFirst).toContain('signingConfig signingConfigs.release');

    const second = runScript(['--after-prebuild', '--root', root]);
    expect(second.status).toBe(0);
    const afterSecond = fs.readFileSync(
      path.join(root, 'android/app/build.gradle'),
      'utf8'
    );
    expect(afterSecond).toBe(afterFirst);
  });

  it('falha no --after-prebuild quando android/app/build.gradle não existe', () => {
    const root = createTempProject({});
    const res = runScript(['--after-prebuild', '--root', root]);
    expect(res.status).toBe(1);
    expect(res.output).toContain('build.gradle não encontrado');
  });
});

describe('Workflow .github/workflows/android-play-store.yml', () => {
  it('configura gatilhos seguros, validação, prebuild, bundleRelease, jarsigner e limpeza', () => {
    expect(fs.existsSync(WORKFLOW)).toBe(true);
    const yaml = fs.readFileSync(WORKFLOW, 'utf8');

    expect(yaml).toContain('workflow_dispatch:');
    expect(yaml).toContain("tags:\n      - 'v*'");
    expect(yaml).not.toContain('pull_request');
    expect(yaml).toContain('environment: production');
    expect(yaml).toContain('npm run check');
    expect(yaml).toContain('npx expo prebuild --platform android --clean --no-install');
    expect(yaml).toContain('./gradlew bundleRelease --no-daemon');
    expect(yaml).toContain('jarsigner -verify -strict');
    expect(yaml).toContain('if: always()');
    expect(yaml).toContain('pg-play-release.keystore');
  });
});
