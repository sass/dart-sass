// Copyright 2024 Google Inc. Use of this source code is governed by an
// MIT-style license that can be found in the LICENSE file or at
// https://opensource.org/licenses/MIT.

import 'package:test/test.dart';

import 'package:sass/src/util/string.dart';
import 'package:sass/src/util/map.dart';

void main() {
  group("toCssIdentifier()", () {
    group("doesn't escape", () {
      test(
        'a double hyphen',
        () => expect('--'.toCssIdentifier(), equals('--')),
      );

      test(
        'a single hyphen with body: true',
        () => expect('-'.toCssIdentifier(body: true), equals('-')),
      );

      group("a starting character", () {
        const chars = {
          'lower-case alphabetic': 'q',
          'upper-case alphabetic': 'E',
          'an underscore': '_',
          'non-ASCII': 'ä',
          'double-width': '👭',
        };

        group("at the very beginning that's", () {
          for (var (name, char) in chars.entryPairs) {
            test(name, () => expect(char.toCssIdentifier(), equals(char)));
          }
        });

        group("after a single hyphen that's", () {
          for (var (name, char) in chars.entryPairs) {
            test(
              name,
              () => expect('-$char'.toCssIdentifier(), equals('-$char')),
            );
          }
        });

        group('with body: true', () {
          test("at the very beginning that's numeric", () {
            expect('1'.toCssIdentifier(body: true), equals('1'));
          });

          test("after a single hyphen that's numeric", () {
            expect('-1'.toCssIdentifier(body: true), equals('-1'));
          });
        });
      });

      group("a middle character", () {
        const chars = {
          'lower-case alphabetic': 'q',
          'upper-case alphabetic': 'E',
          'numeric': '4',
          'an underscore': '_',
          'a hyphen': '-',
          'non-ASCII': 'ä',
          'double-width': '👭',
        };

        group("after a name start that's", () {
          for (var (name, char) in chars.entryPairs) {
            test(
              name,
              () => expect('a$char'.toCssIdentifier(), equals('a$char')),
            );
          }
        });

        group("after a double hyphen that's", () {
          for (var (name, char) in chars.entryPairs) {
            test(
              name,
              () => expect('--$char'.toCssIdentifier(), equals('--$char')),
            );
          }
        });
      });
    });

    group('escapes', () {
      test(
        'a single hyphen',
        () => expect('-'.toCssIdentifier(), equals('\\2d ')),
      );

      group('a starting character', () {
        const chars = {
          'numeric': ('4', '\\34 '),
          'non-printing ASCII': ('\u001f', '\\1f '),
          'delete': ('\u007f', '\\7f '),
          'non-alphanumeric ASCII': ('%', '\\%'),
          'a BMP private-use character': ('\ueabc', '\\eabc '),
          'a supplementary private-use character': ('\u{fabcd}', '\\fabcd '),
        };

        group("at the very beginning that's", () {
          for (var (name, (char, escape)) in chars.entryPairs) {
            test(name, () => expect(char.toCssIdentifier(), equals(escape)));
          }
        });

        group("after a single hyphen that's", () {
          for (var (name, (char, escape)) in chars.entryPairs) {
            test(
              name,
              () => expect('-$char'.toCssIdentifier(), equals('-$escape')),
            );
          }
        });

        group('with body:true', () {
          const chars = {
            'non-printing ASCII': ('\u001f', '\\1f '),
            'delete': ('\u007f', '\\7f '),
            'non-alphanumeric ASCII': ('%', '\\%'),
            'a BMP private-use character': ('\ueabc', '\\eabc '),
            'a supplementary private-use character': ('\u{fabcd}', '\\fabcd '),
          };

          group("at the very beginning that's", () {
            for (var (name, (char, escape)) in chars.entryPairs) {
              test(
                name,
                () => expect(char.toCssIdentifier(body: true), equals(escape)),
              );
            }
          });

          group("after a single hyphen that's", () {
            for (var (name, (char, escape)) in chars.entryPairs) {
              test(
                name,
                () => expect(
                  '-$char'.toCssIdentifier(body: true),
                  equals('-$escape'),
                ),
              );
            }
          });
        });
      });

      group('a middle character', () {
        const chars = {
          'non-printing ASCII': ('\u001f', '\\1f '),
          'delete': ('\u007f', '\\7f '),
          'non-alphanumeric ASCII': ('%', '\\%'),
          'a BMP private-use character': ('\ueabc', '\\eabc '),
          'a supplementary private-use character': ('\u{fabcd}', '\\fabcd '),
        };

        group("after a name start that's", () {
          for (var (name, (char, escape)) in chars.entryPairs) {
            test(
              name,
              () => expect('a$char'.toCssIdentifier(), equals('a$escape')),
            );
          }
        });

        group("after a double hyphen that's", () {
          for (var (name, (char, escape)) in chars.entryPairs) {
            test(
              name,
              () => expect('--$char'.toCssIdentifier(), equals('--$escape')),
            );
          }
        });
      });
    });

    group('throws an error for', () {
      test(
        'the empty string',
        () => expect(''.toCssIdentifier, throwsFormatException),
      );

      const chars = {
        'zero': '\u0000',
        'single high surrogate': '\udabc',
        'single low surrogate': '\udcde',
      };

      group("a starting character that's", () {
        for (var (name, char) in chars.entryPairs) {
          test(name, () => expect(char.toCssIdentifier, throwsFormatException));
        }
      });

      group("after a hyphen that's", () {
        for (var (name, char) in chars.entryPairs) {
          test(
            name,
            () => expect('-$char'.toCssIdentifier, throwsFormatException),
          );
        }
      });

      group("after a name start that's", () {
        for (var (name, char) in chars.entryPairs) {
          test(
            name,
            () => expect('a$char'.toCssIdentifier, throwsFormatException),
          );
        }
      });

      group("after a double hyphen that's", () {
        for (var (name, char) in chars.entryPairs) {
          test(
            name,
            () => expect('--$char'.toCssIdentifier, throwsFormatException),
          );
        }
      });

      group("before a body char that's", () {
        for (var (name, char) in chars.entryPairs) {
          test(
            name,
            () => expect('a${char}b'.toCssIdentifier, throwsFormatException),
          );
        }
      });
    });
  });
}
