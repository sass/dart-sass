// Copyright 2021 Google Inc. Use of this source code is governed by an
// MIT-style license that can be found in the LICENSE file or at
// https://opensource.org/licenses/MIT.

import 'package:charcode/charcode.dart';
import 'package:meta/meta.dart';
import 'package:source_span/source_span.dart';
import 'package:string_scanner/string_scanner.dart';

import '../parse/parser.dart';
import '../parse/stylesheet.dart';
import '../utils.dart';
import 'character.dart';
import 'lazy_file_span.dart';

/// A span that points nowhere.
///
/// This is used for fake AST nodes that will never be presented to the user, as
/// well as for embedded compilation failures that have no associated spans.
@internal
final bogusSpan = SourceFile.decoded([]).span(0);

@internal
extension SpanExtensions on FileSpan {
  /// Like [FileSpan.subspan], but negative indices count from the end of the
  /// span.
  FileSpan slice(int start, [int? end]) {
    if (start < 0) start = length + start;
    if (end != null && end < 0) end = length + end;
    return subspan(start, end);
  }

  /// Returns this span with all whitespace and comments trimmed from both
  /// sides.
  ///
  /// This operation is lazy—it only actually loads or changes the span once its
  /// data is accessed.
  FileSpan trim() => LazyFileSpan(() => _trimLeft()._trimRight());

  /// Returns this span with all leading whitespace and comments trimmed.
  ///
  /// This operation is lazy—it only actually loads or changes the span once its
  /// data is accessed.
  FileSpan trimLeft() => LazyFileSpan(() => _trimLeft());

  /// Returns this span with all leading whitespace and comments trimmed.
  FileSpan _trimLeft() => slice(Parser.indexAfterWhitespaceAndComments(text));

  /// Returns this span with all trailing whitespace and comments trimmed.
  ///
  /// This operation is lazy—it only actually loads or changes the span once its
  /// data is accessed.
  FileSpan trimRight() => LazyFileSpan(() => _trimRight());

  /// Returns this span with all trailing whitespace and comments trimmed.
  FileSpan _trimRight() =>
      slice(0, StylesheetParser.lastIndexOfWhitespaceAndComments(text));

  /// Returns a span covering the trailing whitespace and comments in this span.
  FileSpan initialWhitespace() =>
      slice(0, Parser.indexAfterWhitespaceAndComments(text));

  /// Returns a span covering the trailing whitespace and comments in this span.
  FileSpan trailingWhitespace() =>
      slice(StylesheetParser.lastIndexOfWhitespaceAndComments(text));

  /// Returns the span of the identifier at the start of this span.
  ///
  /// If [includeLeading] is greater than 0, that many additional characters
  /// will be included from the start of this span before looking for an
  /// identifier.
  FileSpan initialIdentifier({int includeLeading = 0}) {
    var scanner = StringScanner(text);
    for (var i = 0; i < includeLeading; i++) {
      scanner.readChar();
    }
    _scanIdentifier(scanner);
    return slice(0, scanner.position);
  }

  /// Returns a subspan excluding the identifier at the start of this span.
  FileSpan withoutInitialIdentifier() {
    var scanner = StringScanner(text);
    _scanIdentifier(scanner);
    return slice(scanner.position);
  }

  /// Returns a subspan excluding a namespace and `.` at the start of this span.
  FileSpan withoutNamespace() => withoutInitialIdentifier().slice(1);

  /// Returns the span of the quoted text at the start of this span.
  ///
  /// This span must start with `"` or `'`.
  FileSpan initialQuoted() {
    var scanner = StringScanner(text);
    var quote = scanner.readChar();
    while (true) {
      var next = scanner.readChar();
      if (next == quote) break;
      if (next == $backslash) scanner.readChar();
    }
    return slice(0, scanner.position);
  }

  /// Returns a subspan excluding an initial at-rule and any whitespace after
  /// it.
  FileSpan withoutInitialAtRule() {
    var scanner = StringScanner(text);
    scanner.expectChar($at);
    _scanIdentifier(scanner);
    return slice(scanner.position).trimLeft();
  }

  /// Returns a span covering the text after this span and before [other].
  ///
  /// Throws an [ArgumentError] if [other.start] isn't on or after `this.end` in
  /// the same file.
  FileSpan between(FileSpan other) {
    if (sourceUrl != other.sourceUrl) {
      throw ArgumentError("$this and $other are in different files.");
    } else if (end.offset > other.start.offset) {
      throw ArgumentError("$this isn't before $other.");
    }

    return file.span(end.offset, other.start.offset);
  }

  /// Returns a span covering the text from the beginning of this span to the
  /// beginning of [inner].
  ///
  /// Throws an [ArgumentError] if [inner] isn't fully within this span.
  FileSpan before(FileSpan inner) {
    if (sourceUrl != inner.sourceUrl) {
      throw ArgumentError("$this and $inner are in different files.");
    } else if (inner.start.offset < start.offset ||
        inner.end.offset > end.offset) {
      throw ArgumentError("$inner isn't inside $this.");
    }

    return file.span(start.offset, inner.start.offset);
  }

  /// Returns a span covering the text from the end of [inner] to the end of
  /// this span.
  ///
  /// Throws an [ArgumentError] if [inner] isn't fully within this span.
  FileSpan after(FileSpan inner) {
    if (sourceUrl != inner.sourceUrl) {
      throw ArgumentError("$this and $inner are in different files.");
    } else if (inner.start.offset < start.offset ||
        inner.end.offset > end.offset) {
      throw ArgumentError("$inner isn't inside $this.");
    }

    return file.span(inner.end.offset, end.offset);
  }

  /// Whether this [FileSpan] contains the [target] FileSpan.
  ///
  /// Validates the FileSpans to be in the same file and for the [target] to be
  /// within this [FileSpan]'s inclusive range `[start,end]`.
  bool contains(FileSpan target) =>
      file.url == target.file.url &&
      start.offset <= target.start.offset &&
      end.offset >= target.end.offset;

  /// Whether this [FileSpan] covers the same region as [other].
  bool equals(FileSpan other) =>
      file.url == other.file.url &&
      start.offset == other.start.offset &&
      end.offset == other.end.offset;
}

/// Consumes an identifier from [scanner].
void _scanIdentifier(StringScanner scanner) {
  loop:
  while (!scanner.isDone) {
    switch (scanner.peekChar()) {
      case $backslash:
        consumeEscapedCharacter(scanner);
      case int(isName: true):
        scanner.readChar();
      case _:
        break loop;
    }
  }
}
