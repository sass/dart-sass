// Copyright 2018 Google Inc. Use of this source code is governed by an
// MIT-style license that can be found in the LICENSE file or at
// https://opensource.org/licenses/MIT.

@TestOn('vm')
library;

import 'package:test/test.dart';

import 'package:sass/sass.dart';
import 'package:pub_semver/pub_semver.dart';

void main() {
  group('Deprecation.forVersion', () {
    test('includes deprecations as of that version', () {
      final version = Version.parse('1.80.0');
      final deprecations = Deprecation.forVersion(version);

      expect(
        deprecations,
        contains(Deprecation.import),
        reason: 'import deprecated in 1.80 (and not obsolete)',
      );
    });

    test('excludes deprecations of newer versions', () {
      final version = Version.parse('1.80.0');
      final deprecations = Deprecation.forVersion(version);

      expect(
        deprecations,
        isNot(contains(Deprecation.listSlash)),
        reason: 'list-slash deprecated as of 2.0',
      );
    });

    test('excludes deprecations that are obsolete', () {
      final version = Version.parse('1.80.0');
      final deprecations = Deprecation.forVersion(version);

      expect(
        deprecations,
        isNot(contains(Deprecation.mixedDecls)),
        reason: 'mixed-decls deprecated in 1.77.7 but obsolete in 1.92.0',
      );
    });
  });
}
