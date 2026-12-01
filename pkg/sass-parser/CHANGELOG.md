## 0.6.0-dev

* `/` is now parsed as slash-separated lists rather than division in SassScript.

* Rename `IfEntry` to `IfExpressionClause` to match Dart Sass's API.

* Compute raws for parsed `Root` nodes, binary operations, color literals,
  function expressions, and `if()` expressions.

* Remove the `IfExpression.afterOpen` raw. In keeping with PostCSS, we can use
  `IfEntry.before` for this without losing any information.

## 0.5.6

* No user-visible changes.

## 0.5.5

* No user-visible changes.

## 0.5.4

* No user-visible changes.

## 0.5.3

* No user-visible changes.

## 0.5.2

* No user-visible changes.

## 0.5.1

* No user-visible changes.

## 0.5.0

* **Breaking change:** Parsed `Interpolation`s no longer normalize CSS escapes,
  which means that `Interpolation.asPlain` is also are not normalized. Use
  `Interpolation.asPlainIdentifier` instead to retrieve a normalized identifier
  for use in checking for specific keywords.

## 0.4.58

* No user-visible changes.

## 0.4.57

* No user-visible changes.

## 0.4.56

* No user-visible changes.

## 0.4.55

* Omit an extra newline that was being added to the end of `Rule.selector` in
  the indented syntax.

## 0.4.54

* No user-visible changes.

## 0.4.53

* No user-visible changes.

## 0.4.52

* No user-visible changes.

## 0.4.51

* No user-visible changes.

## 0.4.50

* No user-visible changes.

## 0.4.49

* No user-visible changes.

## 0.4.48

## 0.4.47

* No user-visible changes.

## 0.4.46

* No user-visible changes.

## 0.4.45

* No user-visible changes.

## 0.4.44

* No user-visible changes.

## 0.4.43

* No user-visible changes.

## 0.4.42

* No user-visible changes.

## 0.4.41

* No user-visible changes.

## 0.4.40

* No user-visible changes.

## 0.4.39

* No user-visible changes.

## 0.4.38

* No user-visible changes.

## 0.4.37

* Add support for the CSS `if()` expression and its Sass extensions.

## 0.4.36

* No user-visible changes.

## 0.4.35

* No user-visible changes.

## 0.4.34

* No user-visible changes.

## 0.4.33

* Add support for parsing selectors.

## 0.4.32

* No user-visible changes.

## 0.4.31

* No user-visible changes.

## 0.4.30

* No user-visible changes.

## 0.4.29

* No user-visible changes.

## 0.4.28

* No user-visible changes.

## 0.4.27

* No user-visible changes.

## 0.4.26

* No user-visible changes.

## 0.4.25

* No user-visible changes.

## 0.4.24

* No user-visible changes.

## 0.4.23

* Update types for compatibility with the latest PostCSS.

* **Potentially-breaking bug fix**: parenthesized, comma-separated lists are now
  correctly wrapped in a `ParenthesizedExpression`.

## 0.4.22

* No user-visible changes.

## 0.4.21

* No user-visible changes.

## 0.4.20

* No user-visible changes.

## 0.4.19

* No user-visible changes.

## 0.4.18

## 0.4.17

* No user-visible changes.

## 0.4.16

* Use union types rather than base classes for Sass nodes wherever possible.
  This makes it possible for TypeScript to automatically narrow node types based
  on `sassType` checks.

* Add support for parsing null literals.

* Add support for parsing parenthesized expressions.

* Add support for parsing selector expressions.

* Add support for parsing the `supports()` function in `@import` modifiers.

* Add support for parsing unary operation expressions.

* Add support for parsing variable expressions.

## 0.4.15

* Add support for parsing list expressions.

* Add support for parsing map expressions.

* Add support for parsing function calls.

* Add support for parsing interpolated function calls.

## 0.4.14

* Add support for parsing color expressions.

## 0.4.13

* No user-visible changes.

## 0.4.12

* Fix more bugs in the automated release process.

## 0.4.11

* Fix the automated release process.

## 0.4.10

* Add support for parsing the `@import` rule.

## 0.4.9

* Add support for parsing the `@include` rule.

* Add support for parsing declarations.

* Add support for parsing the `@if` and `@else` rules.

* Fix the deploy of this package so that it actually contains the package's
  compiled contents.

## 0.4.8

* Add support for parsing the `@mixin` rule.

* Add support for parsing the `@return` rule.

## 0.4.7

* No user-visible changes.

## 0.4.6

* No user-visible changes.

## 0.4.5

* Add support for parsing the `@forward` rule.

## 0.4.4

* No user-visible changes.

## 0.4.3

* Add support for parsing the `@while` rule.

## 0.4.2

* Add support for parsing variable declarations.

* Add support for parsing the `@warn` rule.

## 0.4.1

* Add `BooleanExpression` and `NumberExpression`.

* Add support for parsing the `@use` rule.

## 0.4.0

* **Breaking change:** Warnings are no longer emitted during parsing, so the
  `logger` option has been removed from `SassParserOptions`.

## 0.3.2

* No user-visible changes.

## 0.3.1

* No user-visible changes.

## 0.3.0

* No user-visible changes.

## 0.2.6

* No user-visible changes.

## 0.2.5

* Add support for parsing the `@supports` rule.

## 0.2.4

* No user-visible changes.

## 0.2.3

* No user-visible changes.

## 0.2.2

* No user-visible changes.

## 0.2.1

* No user-visible changes.

## 0.2.0

* Initial unstable release.
