import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compareVersions,
  extractReleaseVersionCode,
  isEligibleAppUpdate,
} from './appUpdater';

test('extractReleaseVersionCode parses versionCode from GitHub release notes cleanly', () => {
  assert.equal(
    extractReleaseVersionCode(
      'Automated signed Android release build #9 (versionCode 18)'
    ),
    18
  );
  assert.equal(extractReleaseVersionCode('versionCode: 21'), 21);
  assert.equal(extractReleaseVersionCode('Release without code'), null);
  assert.equal(extractReleaseVersionCode(null), null);
});

test('isEligibleAppUpdate blocks Android versionCode downgrades (e.g. v1.0.7 code 17 -> v1.1.0 code 16)', () => {
  assert.equal(compareVersions('1.1.0', '1.0.7'), 1);

  // Even though 1.1.0 > 1.0.7, versionCode 16 < 17 would fail on Android with INSTALL_FAILED_VERSION_DOWNGRADE
  assert.equal(
    isEligibleAppUpdate({
      installedVersionName: '1.0.7',
      installedVersionCode: 17,
      releaseVersionName: '1.1.0',
      releaseVersionCode: 16,
    }),
    false
  );

  // Same versionCode is not an update
  assert.equal(
    isEligibleAppUpdate({
      installedVersionName: '1.2.0',
      installedVersionCode: 18,
      releaseVersionName: '1.2.0',
      releaseVersionCode: 18,
    }),
    false
  );

  // Strictly higher versionCode + newer versionName (v1.0.7 code 17 -> v1.2.0 code 18) is eligible
  assert.equal(
    isEligibleAppUpdate({
      installedVersionName: '1.0.7',
      installedVersionCode: 17,
      releaseVersionName: '1.2.0',
      releaseVersionCode: 18,
    }),
    true
  );

  // Strictly higher versionCode + newer versionName (v1.1.0 code 16 -> v1.2.0 code 18) is eligible
  assert.equal(
    isEligibleAppUpdate({
      installedVersionName: '1.1.0',
      installedVersionCode: 16,
      releaseVersionName: '1.2.0',
      releaseVersionCode: 18,
    }),
    true
  );

  // Fallback when release notes omit versionCode relies on semver comparison
  assert.equal(
    isEligibleAppUpdate({
      installedVersionName: '1.1.0',
      installedVersionCode: 16,
      releaseVersionName: '1.2.0',
      releaseVersionCode: null,
    }),
    true
  );
});
