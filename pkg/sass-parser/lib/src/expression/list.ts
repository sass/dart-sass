// Copyright 2025 Google Inc. Use of this source code is governed by an
// MIT-style license that can be found in the LICENSE file or at
// https://opensource.org/licenses/MIT.

import * as postcss from 'postcss';

import {Container} from '../container';
import {LazyRaws} from '../lazy-raws';
import {LazySource} from '../lazy-source';
import {NodeProps} from '../node';
import type * as sassInternal from '../sass-internal';
import * as utils from '../utils';
import {AnyExpression, Expression, ExpressionProps} from '.';
import {convertExpression} from './convert';
import {fromProps} from './from-props';

/**
 * Possible separators for Sass lists. `' '` indicates a list that's separated
 * on expression boundaries, not necessarily a space character specifically.
 * `null` indicates a zero- or one-element list that doesn't explicitly specify
 * a separator.
 *
 * @category Expression
 */
export type ListSeparator = ' ' | ',' | '/' | null;

/**
 * The initializer properties for {@link ListExpression}.
 *
 * @category Expression
 */
export interface ListExpressionProps extends NodeProps {
  raws?: ListExpressionRaws;
  separator: ListSeparator;
  nodes: Array<AnyExpression | ExpressionProps>;
  brackets?: boolean;
}

// TODO: Parse strings.
/**
 * The type of new nodes that can be passed into a list expression.
 *
 * @category Expression
 */
export type NewNodeForListExpression =
  | AnyExpression
  | ReadonlyArray<AnyExpression>
  | ExpressionProps
  | ReadonlyArray<ExpressionProps>
  | undefined;

/**
 * Raws indicating how to precisely serialize a {@link ListExpression}.
 *
 * @category Expression
 */
export interface ListExpressionRaws {
  /**
   * The whitespace between the opening bracket and the first expression.
   *
   * For zero-element lists, this is the whitespace between the brackets.
   *
   * This is ignored for unbracketed lists with more than zero elements.
   */
  afterOpen?: string;

  /**
   * The whitespace between the last comma and the closing bracket.
   *
   * This is only set automatically for lists with trailing commas.
   *
   * This is ignored for unbracketed lists with more than zero elements.
   */
  beforeClose?: string;

  /**
   * Whether this list has a trailing comma.
   *
   * Ignored if {@link ListExpression.separator} isn't `','`, or if the
   * expression has fewer than two elements.
   */
  trailingComma?: boolean;

  /**
   * The whitespace before and after each expression in the list.
   *
   * For space-separated lists, `before` is never automatically set. For comma-
   * or slash-separated lists, `before` is the whitespace between the previous
   * separator and the expression and `after` is the whitespace between the
   * expression and the next separator or the closing bracket.
   */
  expressions?: Array<{before?: string; after?: string} | undefined>;
}

/**
 * An expression representing a list literal in Sass.
 *
 * @category Expression
 */
export class ListExpression
  extends Expression
  implements Container<AnyExpression, NewNodeForListExpression>
{
  readonly sassType = 'list' as const;
  declare raws: ListExpressionRaws;

  /** This list's separator. */
  get separator(): ListSeparator {
    return this._separator;
  }
  set separator(separator: ListSeparator) {
    // TODO - postcss/postcss#1957: Mark this as dirty
    this._separator = separator;
  }
  declare private _separator: ListSeparator;

  /**
   * Whether the list has square brackets (as opposed to no brackets). This
   * defaults to false.
   */
  get brackets(): boolean {
    return this._brackets;
  }
  set brackets(brackets: boolean) {
    // TODO - postcss/postcss#1957: Mark this as dirty
    this._brackets = brackets;
  }
  declare private _brackets: boolean;

  get nodes(): ReadonlyArray<AnyExpression> {
    return this._nodes!;
  }
  /** @hidden */
  set nodes(nodes: Array<AnyExpression>) {
    // This *should* only ever be called by the superclass constructor.
    this._nodes = nodes;
  }
  declare private _nodes?: Array<AnyExpression>;

  /**
   * Iterators that are currently active within this list. Their indices refer
   * to the last position that has already been sent to the callback, and are
   * updated when {@link _nodes} is modified.
   */
  readonly #iterators: Array<{index: number}> = [];

  constructor(defaults: ListExpressionProps);
  /** @hidden */
  constructor(_: undefined, inner: sassInternal.ListExpression);
  constructor(defaults?: object, inner?: sassInternal.ListExpression) {
    super(defaults);
    if (inner) {
      this.source = new LazySource(inner);
      this.raws = new LazyListExpressionRaws(inner);
      this.nodes = [];
      for (const expression of inner.contents) {
        this.append(convertExpression(expression));
      }
      this.separator = inner.separator.separator ?? null;
      this.brackets = inner.hasBrackets;
    }
    this.brackets ??= false;
  }

  clone(overrides?: Partial<ListExpressionProps>): this {
    return utils.cloneNode(this, overrides, [
      'separator',
      'brackets',
      'nodes',
      'raws',
    ]);
  }

  toJSON(): object;
  /** @hidden */
  toJSON(_: string, inputs: Map<postcss.Input, number>): object;
  toJSON(_?: string, inputs?: Map<postcss.Input, number>): object {
    return utils.toJSON(this, ['separator', 'brackets', 'nodes'], inputs);
  }

  append(...nodes: NewNodeForListExpression[]): this {
    // TODO - postcss/postcss#1957: Mark this as dirty
    this._nodes!.push(...this._normalizeList(nodes));
    return this;
  }

  each(
    callback: (node: AnyExpression, index: number) => false | void,
  ): false | undefined {
    const iterator = {index: 0};
    this.#iterators.push(iterator);

    try {
      while (iterator.index < this.nodes.length) {
        const result = callback(this.nodes[iterator.index], iterator.index);
        if (result === false) return false;
        iterator.index += 1;
      }
      return undefined;
    } finally {
      this.#iterators.splice(this.#iterators.indexOf(iterator), 1);
    }
  }

  every(
    condition: (
      node: AnyExpression,
      index: number,
      nodes: ReadonlyArray<AnyExpression>,
    ) => boolean,
  ): boolean {
    return this.nodes.every(condition);
  }

  index(child: AnyExpression | number): number {
    return typeof child === 'number' ? child : this.nodes.indexOf(child);
  }

  insertAfter(
    oldNode: AnyExpression | number,
    newNode: NewNodeForListExpression,
  ): this {
    // TODO - postcss/postcss#1957: Mark this as dirty
    const index = this.index(oldNode);
    const normalized = this._normalize(newNode);
    this._nodes!.splice(index + 1, 0, ...normalized);

    for (const iterator of this.#iterators) {
      if (iterator.index > index) iterator.index += normalized.length;
    }

    return this;
  }

  insertBefore(
    oldNode: AnyExpression | number,
    newNode: NewNodeForListExpression,
  ): this {
    // TODO - postcss/postcss#1957: Mark this as dirty
    const index = this.index(oldNode);
    const normalized = this._normalize(newNode);
    this._nodes!.splice(index, 0, ...normalized);

    for (const iterator of this.#iterators) {
      if (iterator.index >= index) iterator.index += normalized.length;
    }

    return this;
  }

  prepend(...nodes: NewNodeForListExpression[]): this {
    // TODO - postcss/postcss#1957: Mark this as dirty
    const normalized = this._normalizeList(nodes);
    this._nodes!.unshift(...normalized);

    for (const iterator of this.#iterators) {
      iterator.index += normalized.length;
    }

    return this;
  }

  push(child: AnyExpression): this {
    return this.append(child);
  }

  removeAll(): this {
    // TODO - postcss/postcss#1957: Mark this as dirty
    for (const node of this.nodes) {
      node.parent = undefined;
    }
    this._nodes!.length = 0;
    return this;
  }

  removeChild(child: AnyExpression | number): this {
    // TODO - postcss/postcss#1957: Mark this as dirty
    const index = this.index(child);
    const argument = this._nodes![index];
    if (argument) argument.parent = undefined;
    this._nodes!.splice(index, 1);

    for (const iterator of this.#iterators) {
      if (iterator.index >= index) iterator.index--;
    }

    return this;
  }

  some(
    condition: (
      node: AnyExpression,
      index: number,
      nodes: ReadonlyArray<AnyExpression>,
    ) => boolean,
  ): boolean {
    return this.nodes.some(condition);
  }

  get first(): AnyExpression | undefined {
    return this.nodes[0];
  }

  get last(): AnyExpression | undefined {
    return this.nodes[this.nodes.length - 1];
  }

  /** @hidden */
  toString(): string {
    let result = '';

    if (this.brackets || this.nodes.length === 0) {
      if (this.brackets) {
        result += '[';
      } else {
        result += '(';
      }
      result += this.raws?.afterOpen ?? '';
    }

    const rawExpressions = this.raws.expressions;
    for (let i = 0; i < this.nodes.length; i++) {
      const element = this.nodes[i];
      const raw = rawExpressions?.[i];
      result +=
        raw?.before ??
        (i > 0 && (this.separator === ',' || this.separator === '/')
          ? ' '
          : '');
      result += element;
      result +=
        raw?.after ??
        (i < this.nodes.length - 1 && this.separator !== ',' ? ' ' : '');
      result +=
        i < this.nodes.length - 1 &&
        this.separator !== ' ' &&
        this.separator !== null
          ? this.separator
          : '';
    }

    if (
      this.separator === ',' &&
      (this.nodes.length < 2 || this.raws.trailingComma)
    ) {
      result += ',';
    }
    if (this.brackets || this.nodes.length === 0) {
      result += this.raws?.beforeClose ?? '';
      if (this.brackets) {
        result += ']';
      } else {
        result += ')';
      }
    }

    return result;
  }

  /**
   * Normalizes a single argument declaration or list of arguments.
   */
  private _normalize(nodes: NewNodeForListExpression): AnyExpression[] {
    if (nodes === undefined) return [];
    const normalized: AnyExpression[] = [];
    for (const node of Array.isArray(nodes) ? nodes : [nodes]) {
      if (node === undefined) {
        continue;
      } else if ('sassType' in node) {
        node.parent = this;
        normalized.push(node);
      } else {
        const constructed = fromProps(node);
        constructed.parent = this;
        normalized.push(constructed);
      }
    }
    return normalized;
  }

  /** Like {@link _normalize}, but also flattens a list of nodes. */
  private _normalizeList(
    nodes: ReadonlyArray<NewNodeForListExpression>,
  ): AnyExpression[] {
    const result: Array<AnyExpression> = [];
    for (const node of nodes) {
      result.push(...this._normalize(node));
    }
    return result;
  }

  /** @hidden */
  get nonStatementChildren(): ReadonlyArray<AnyExpression> {
    return this.nodes;
  }
}

class LazyListExpressionRaws
  extends LazyRaws<sassInternal.ListExpression>
  implements ListExpressionRaws
{
  declare afterOpen?: string;
  declare beforeClose?: string;
  declare trailingComma?: boolean;
  declare expressions?: Array<{before?: string; after?: string} | undefined>;

  constructor(inner: sassInternal.ListExpression) {
    super(inner, ['afterOpen', 'beforeClose', 'trailingComma', 'expressions']);
  }

  protected _computeRaws(): void {
    const bracketsOrParens =
      this._node.hasBrackets || this._node.contents.length === 0;
    const couldHaveComma =
      this._node.contents.length > 0 &&
      (this._node.separator.separator === ',' ||
        !this._node.separator.separator);
    this._setRawDefault('afterOpen', () => {
      if (!bracketsOrParens) return undefined;
      const first = this._node.contents[0];
      return (
        first
          ? this._node.span.slice(1).before(first.span)
          : this._node.span.slice(1, -1)
      ).text;
    });

    const last = this._node.contents.at(-1)?.span;
    // [a , ]  (a , )  [a ]  (a )  [ ]        ( )
    //   ^^^     ^^      ^    ><   undefined  undefined
    const afterWithComma = last
      ? (bracketsOrParens
          ? this._node.span.slice(0, -1)
          : this._node.span
        ).after(last)
      : undefined;

    let comma: sassInternal.FileSpan | undefined;
    if (couldHaveComma) {
      if (bracketsOrParens) {
        // [a , ]  (a , )  [a ]  [ ]        ( )
        //    ^^      ^^     ><  undefined  undefined
        const trimmed = afterWithComma?.trimLeft();
        if (trimmed && trimmed.length > 0) comma = trimmed.slice(0, 1);
      } else if (afterWithComma?.text.at(-1) === ',') {
        comma = afterWithComma.slice(-1);
      }
    }
    this._setRawDefault('trailingComma', () =>
      couldHaveComma ? !!comma : undefined,
    );

    this._setRawDefault('beforeClose', () => {
      if (!bracketsOrParens || !comma) return undefined;
      return this._node.span.after(comma).slice(0, -1).text;
    });

    this._setRawDefault('expressions', () => {
      if (this._node.contents.length === 0) return undefined;

      let lastSeparator: sassInternal.FileSpan | undefined;
      const visibleSeparator =
        this._node.separator.separator === ',' ||
        this._node.separator.separator === '/';
      const result: Array<{before?: string; after?: string}> = [];
      for (let i = 0; i < this._node.contents.length; i++) {
        const element = this._node.contents[i]!;
        const next = this._node.contents[i + 1];
        const before = lastSeparator?.between(element.span);

        let after: sassInternal.FileSpan;
        if (next) {
          // [a , b]  [a b]
          //   ^^^      ^
          const afterWithSeparator = element.span.between(next.span);
          if (visibleSeparator) {
            after = afterWithSeparator.initialWhitespace();
            lastSeparator = afterWithSeparator.after(after).slice(0, 1);
          } else {
            after = afterWithSeparator;
          }
        } else {
          after = comma ? afterWithComma!.initialWhitespace() : afterWithComma!;
        }

        result.push({before: before?.text, after: after.text});
      }
      return result;
    });
  }
}
