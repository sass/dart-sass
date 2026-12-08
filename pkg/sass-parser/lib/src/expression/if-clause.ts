// Copyright 2025 Google Inc. Use of this source code is governed by an
// MIT-style license that can be found in the LICENSE file or at
// https://opensource.org/licenses/MIT.

import * as postcss from 'postcss';

import {AnyExpression, ExpressionProps} from './index';
import {fromProps} from './from-props';
import {Node, NodeProps} from '../node';
import {LazyRaws} from '../lazy-raws';
import * as utils from '../utils';
import {
  AnyIfConditionExpression,
  IfConditionExpressionProps,
} from './if-condition-expression';
import {fromProps as ifConditionExpressionFromProps} from './if-condition-expression/from-props';
import {IfExpression} from './if';
import * as sassInternal from '../sass-internal';
import {convertExpression} from './convert';
import {convertIfConditionExpression} from './if-condition-expression/convert';

/**
 * The set of raws supported by {@link IfExpressionClause}.
 *
 * @category Expression
 */
export interface IfExpressionClauseRaws {
  /**
   * The exact formatting of the `else` keyword. This is only set if this entry
   * uses `else` in place of a condition.
   */
  else?: string;

  /** The whitespace before the condition. */
  before?: string;

  /** The whitespace and colon between the condition and its value. */
  between?: string;

  /**
   * The space symbols between the end value and the semicolon afterwards. Always
   * empty for an entry that doesn't have a trailing semicolon.
   */
  after?: string;
}

/**
 * The initializer properties for {@link IfExpressionClause} passed as an
 * options object.
 *
 * @category Expression
 */
export interface IfExpressionClauseObjectProps extends NodeProps {
  raws?: IfExpressionClauseRaws;
  condition: AnyIfConditionExpression | IfConditionExpressionProps | 'else';
  value: AnyExpression | ExpressionProps;
}

/**
 * The initializer properties for {@link IfExpressionClause}.
 *
 * @category Expression
 */
export type IfExpressionClauseProps =
  | IfExpressionClauseObjectProps
  | [
      AnyIfConditionExpression | IfConditionExpressionProps | 'else',
      AnyExpression | ExpressionProps,
    ];

/**
 * A single condition/value pair in an {@link IfExpression}.
 *
k * @category Expression
 */
export class IfExpressionClause extends Node {
  readonly sassType = 'if-expression-clause' as const;
  declare raws: IfExpressionClauseRaws;
  declare parent: IfExpression | undefined;

  /** The entry's condition. */
  get condition(): AnyIfConditionExpression | 'else' {
    return this._condition!;
  }
  set condition(
    condition: AnyIfConditionExpression | IfConditionExpressionProps | 'else',
  ) {
    if (typeof this._condition === 'object') this._condition.parent = undefined;
    if (typeof condition === 'object') {
      const built = ifConditionExpressionFromProps(condition);
      built.parent = this;
      this._condition = built;
    } else {
      this._condition = condition;
    }
  }
  declare private _condition?: AnyIfConditionExpression | 'else';

  /** The entry's value. */
  get value(): AnyExpression {
    return this._value!;
  }
  set value(value: AnyExpression | ExpressionProps) {
    if (this._value) this._value.parent = undefined;
    const built = 'sassType' in value ? value : fromProps(value);
    built.parent = this;
    this._value = built;
  }
  declare private _value?: AnyExpression;

  constructor(defaults: IfExpressionClauseProps);
  /** @hidden */
  constructor(
    _: undefined,
    inner: sassInternal.IfExpressionClause,
    parent: sassInternal.IfExpression,
    previous?: sassInternal.IfExpressionClause,
  );
  constructor(
    defaults?: object,
    inner?: sassInternal.IfExpressionClause,
    parent?: sassInternal.IfExpression,
    previous?: sassInternal.IfExpressionClause,
  ) {
    if (Array.isArray(defaults)) {
      defaults = {condition: defaults[0], value: defaults[1]};
    }
    super(defaults);
    if (inner) {
      this.condition = inner.condition
        ? convertIfConditionExpression(inner.condition)
        : 'else';
      this.value = convertExpression(inner.value);
      this.raws = new LazyIfExpressionClauseRaws(inner, parent!, previous);
    }
    this.raws ??= {};
  }

  clone(overrides?: Partial<IfExpressionClauseObjectProps>): this {
    return utils.cloneNode(this, overrides, ['raws', 'condition', 'value']);
  }

  toJSON(): object;
  /** @hidden */
  toJSON(_: string, inputs: Map<postcss.Input, number>): object;
  toJSON(_?: string, inputs?: Map<postcss.Input, number>): object {
    return utils.toJSON(this, ['condition', 'value'], inputs);
  }

  /** @hidden */
  toString(): string {
    return (
      (this.condition === 'else'
        ? (this.raws.else ?? 'else')
        : this.condition) +
      (this.raws.between ?? ': ') +
      this.value
    );
  }

  /** @hidden */
  get nonStatementChildren(): ReadonlyArray<
    AnyExpression | AnyIfConditionExpression
  > {
    const children = [];
    if (typeof this.condition === 'object') children.push(this.condition);
    children.push(this.value);
    return children;
  }
}

class LazyIfExpressionClauseRaws
  extends LazyRaws<sassInternal.IfExpressionClause>
  implements IfExpressionClauseRaws
{
  declare _parent: sassInternal.IfExpression;
  declare _previous: sassInternal.IfExpressionClause;
  declare else?: string;
  declare before?: string;
  declare between?: string;
  declare after?: string;

  constructor(
    inner: sassInternal.IfExpressionClause,
    parent: sassInternal.IfExpression,
    previous?: sassInternal.IfExpressionClause,
  ) {
    super(inner, ['else', 'before', 'between', 'after']);

    Object.defineProperty(this, '_parent', {
      enumerable: false,
      writable: false,
      value: parent,
    });

    Object.defineProperty(this, '_previous', {
      enumerable: false,
      writable: false,
      value: previous,
    });
  }

  protected _computeRaws(): void {
    const elseSpan = this._node.condition
      ? undefined
      : this._node.span.initialIdentifier();
    this._setRawDefault('else', () => elseSpan?.text);

    this._setRawDefault('before', () => {
      if (this._previous) {
        // if(a: b ; c: d)
        //         ^^
        const between = this._previous.span.between(this._node.span).trimLeft();
        // if(a: b ; c: d)
        //          ^
        return between.slice(1).text;
      } else {
        // if( a: b )
        //   ^^^^^^^^
        const parens = this._parent.span.withoutInitialIdentifier();
        // if( a: b )
        //    ^^^^^^
        const inParens = parens.slice(1, -1);
        // if( a: b )
        //    ^
        return inParens.before(this._node.span).text;
      }
    });

    this._setRawDefault(
      'between',
      () =>
        (
          this._node.condition?.span.between(this._node.value.span) ??
          elseSpan!.between(this._node.value.span)
        ).text,
    );

    this._setRawDefault(
      'after',
      () =>
        this._parent.span.after(this._node.value.span).initialWhitespace().text,
    );
  }

  protected _cloneWithoutRaws(): this {
    return new LazyIfExpressionClauseRaws(
      this._node,
      this._parent,
      this._previous,
    ) as this;
  }
}
