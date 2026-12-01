// Copyright 2025 Google Inc. Use of this source code is governed by an
// MIT-style license that can be found in the LICENSE file or at
// https://opensource.org/licenses/MIT.

import * as postcss from 'postcss';

import {Container} from '../container';
import {LazyRaws} from '../lazy-raws';
import {LazySource} from '../lazy-source';
import {Node, NodeProps} from '../node';
import type * as sassInternal from '../sass-internal';
import * as utils from '../utils';
import {Expression} from '.';
import {IfExpressionClause, IfExpressionClauseProps} from './if-clause';

/**
 * The initializer properties for {@link IfExpression}.
 *
 * @category Expression
 */
export interface IfExpressionProps extends NodeProps {
  raws?: IfExpressionRaws;
  nodes: Array<IfExpressionClause | IfExpressionClauseProps>;
}

// TODO: Parse strings.
/**
 * The type of new node pairs that can be passed into an `if()` expression.
 *
 * @category Expression
 */
export type NewNodeForIfExpression =
  | IfExpressionClause
  | IfExpressionClauseProps
  | ReadonlyArray<IfExpressionClause>
  | ReadonlyArray<IfExpressionClauseProps>
  | undefined;

/**
 * Raws indicating how to precisely serialize a {@link IfExpression}.
 *
 * @category Expression
 */
export interface IfExpressionRaws {
  /**
   * The whitespace between the last semicolon and the closing bracket.
   *
   * This is only set automatically for expressions with trailing semicolons.
   */
  beforeClose?: string;

  /**
   * Whether this expression has a trailing semicolon.
   *
   * Ignored if the expression has zero elements.
   */
  trailingSemi?: boolean;
}

/**
 * An expression representing an `if()` function in Sass.
 *
 * **Note:** Unlike other expression types, this can't be constructed from a
 * property object alone, because [IfExpressionProps] may be ambiguous with
 * [MapExpressionProps]. Instead, call `new IfExpression()` explicitly: For
 * example:
 *
 * ```ts
 * string.text.append(new IfExpression([
 *   [{variableName: 'important'}, {text: ' !important'}],
 *   ['else', {text: ''}],
 * ]));
 * ```
 *
 * @category Expression
 */
export class IfExpression
  extends Expression
  implements Container<IfExpressionClause, NewNodeForIfExpression>
{
  readonly sassType = 'if-expr' as const;
  declare raws: IfExpressionRaws;

  get nodes(): ReadonlyArray<IfExpressionClause> {
    return this._nodes!;
  }
  /** @hidden */
  set nodes(nodes: Array<IfExpressionClause>) {
    // This *should* only ever be called by the superclass constructor.
    this._nodes = nodes;
  }
  declare private _nodes?: Array<IfExpressionClause>;

  /**
   * Iterators that are currently active within this expression. Their indices
   * refer to the last position that has already been sent to the callback, and
   * are updated when {@link _nodes} is modified.
   */
  readonly #iterators: Array<{index: number}> = [];

  constructor(
    defaults:
      IfExpressionProps | Array<IfExpressionClause | IfExpressionClauseProps>,
  );
  /** @hidden */
  constructor(_: undefined, inner: sassInternal.IfExpression);
  constructor(defaults?: object, inner?: sassInternal.IfExpression) {
    super(defaults);
    if (inner) {
      this.source = new LazySource(inner);
      this.raws = new LazyIfExpressionRaws(inner);
      this.nodes = [];
      let previous: sassInternal.IfExpressionClause | undefined;
      for (const clause of inner.clauses) {
        this.append(new IfExpressionClause(undefined, clause, inner, previous));
        previous = clause;
      }
    }
  }

  clone(overrides?: Partial<IfExpressionProps>): this {
    return utils.cloneNode(this, overrides, ['nodes', 'raws']);
  }

  toJSON(): object;
  /** @hidden */
  toJSON(_: string, inputs: Map<postcss.Input, number>): object;
  toJSON(_?: string, inputs?: Map<postcss.Input, number>): object {
    return utils.toJSON(this, ['nodes'], inputs);
  }

  append(...nodes: NewNodeForIfExpression[]): this {
    // TODO - postcss/postcss#1957: Mark this as dirty
    this._nodes!.push(...this._normalizeList(nodes));
    return this;
  }

  each(
    callback: (node: IfExpressionClause, index: number) => false | void,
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
      node: IfExpressionClause,
      index: number,
      nodes: ReadonlyArray<IfExpressionClause>,
    ) => boolean,
  ): boolean {
    return this.nodes.every(condition);
  }

  index(child: IfExpressionClause | number): number {
    return typeof child === 'number' ? child : this.nodes.indexOf(child);
  }

  insertAfter(
    oldNode: IfExpressionClause | number,
    newNode: NewNodeForIfExpression,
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
    oldNode: IfExpressionClause | number,
    newNode: NewNodeForIfExpression,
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

  prepend(...nodes: NewNodeForIfExpression[]): this {
    // TODO - postcss/postcss#1957: Mark this as dirty
    const normalized = this._normalizeList(nodes);
    this._nodes!.unshift(...normalized);

    for (const iterator of this.#iterators) {
      iterator.index += normalized.length;
    }

    return this;
  }

  push(child: IfExpressionClause): this {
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

  removeChild(child: IfExpressionClause | number): this {
    // TODO - postcss/postcss#1957: Mark this as dirty
    const index = this.index(child);
    const node = this._nodes![index];
    if (node) node.parent = undefined;
    this._nodes!.splice(index, 1);

    for (const iterator of this.#iterators) {
      if (iterator.index >= index) iterator.index--;
    }

    return this;
  }

  some(
    condition: (
      node: IfExpressionClause,
      index: number,
      nodes: ReadonlyArray<IfExpressionClause>,
    ) => boolean,
  ): boolean {
    return this.nodes.some(condition);
  }

  get first(): IfExpressionClause | undefined {
    return this.nodes[0];
  }

  get last(): IfExpressionClause | undefined {
    return this.nodes[this.nodes.length - 1];
  }

  /** @hidden */
  toString(): string {
    let result = 'if(';

    for (let i = 0; i < this.nodes.length; i++) {
      const entry = this.nodes[i];
      result +=
        (entry.raws.before ?? (i > 0 ? ' ' : '')) +
        entry +
        (entry.raws.after ?? '') +
        (i < this.nodes.length - 1 ? ';' : '');
    }

    if (this.raws.trailingSemi && this.nodes.length > 0) result += ';';
    result += (this.raws?.beforeClose ?? '') + ')';
    return result;
  }

  /**
   * Normalizes a single argument declaration or list of arguments.
   */
  private _normalize(nodes: NewNodeForIfExpression): Array<IfExpressionClause> {
    if (nodes === undefined) return [];
    const normalized: Array<IfExpressionClause> = [];
    // We need a lot of weird casts here because TypeScript gets confused by the
    // way these types overlap.
    const nodesArray: Array<IfExpressionClause | IfExpressionClauseProps> =
      Array.isArray(nodes)
        ? // nodes is now
          // | [Expression | ExpressionProps, Expression | ExpressionProps]
          // | ReadonlyArray<IfExpressionClause>
          // | ReadonlyArray<IfExpressionClauseProps>
          // ReadonlyArray<IfExpressionClause>
          isIfExpressionClause(nodes[0]) ||
          // ReadonlyArray<IfExpressionClauseProps> when the first entry is
          // [Expression | ExpressionProps, Expression | ExpressionProps].
          Array.isArray(nodes[0]) ||
          // ReadonlyArray<IfExpressionClauseProps> when the first entry is
          // IfExpressionClauseObjectProps.
          (typeof nodes[0] === 'object' &&
            'condition' in nodes[0] &&
            'value' in nodes[0])
          ? (nodes as unknown as Array<
              IfExpressionClause | IfExpressionClauseProps
            >)
          : // If it's not one of the above patterns, it must be a raw IfExpressionClauseProps
            // of the form [Expression | ExpressionProps, Expression |
            // ExpressionProps].
            [nodes]
        : [nodes as IfExpressionClauseProps];
    for (const node of nodesArray) {
      if (node === undefined) {
        continue;
      } else if ('sassType' in node) {
        if (!isIfExpressionClause(node)) {
          throw new Error(
            `Unexpected "${(node as unknown as Node).sassType}", expected ` +
              '"if-expression-clause".',
          );
        }
        node.parent = this;
        normalized.push(node);
      } else {
        const entry = new IfExpressionClause(node);
        entry.parent = this;
        normalized.push(entry);
      }
    }
    return normalized;
  }

  /** Like {@link _normalize}, but also flattens a list of nodes. */
  private _normalizeList(
    nodes: ReadonlyArray<NewNodeForIfExpression>,
  ): Array<IfExpressionClause> {
    const result: Array<IfExpressionClause> = [];
    for (const node of nodes) {
      result.push(...this._normalize(node));
    }
    return result;
  }

  /** @hidden */
  get nonStatementChildren(): ReadonlyArray<IfExpressionClause> {
    return this.nodes;
  }
}

function isIfExpressionClause(value: unknown): value is IfExpressionClause {
  return (
    !!value &&
    typeof value === 'object' &&
    'sassType' in value &&
    value.sassType === 'if-expression-clause'
  );
}

class LazyIfExpressionRaws
  extends LazyRaws<sassInternal.IfExpression>
  implements IfExpressionRaws
{
  declare beforeClose?: string;
  declare trailingSemi?: boolean;

  constructor(inner: sassInternal.IfExpression) {
    super(inner, ['beforeClose', 'trailingSemi']);
  }

  protected _computeRaws(): void {
    // if( a: b ; )    if( a: b )
    //   ^^^^^^^^^^      ^^^^^^^^
    const parens = this._node.span.withoutInitialIdentifier();
    // if( a: b ; )    if( a: b )
    //    ^^^^^^^^        ^^^^^^
    const inParens = parens.subspan(1, parens.length - 1);
    // if( a: b ; )    if( a: b )
    //           ^             ^
    const beforeClose = inParens.trailingWhitespace();
    this._setRawDefault('beforeClose', () => beforeClose.text);
    this._setRawDefault('trailingSemi', () => {
      const i = beforeClose.start.offset - 1; // potential semicolon index
      return (
        beforeClose.file.getText(i, i + 1) === ';' &&
        beforeClose.file.getText(i - 1, i) !== '\\'
      );
    });
  }
}
