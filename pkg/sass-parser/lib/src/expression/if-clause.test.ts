// Copyright 2025 Google Inc. Use of this source code is governed by an
// MIT-style license that can be found in the LICENSE file or at
// https://opensource.org/licenses/MIT.

import {
  IfConditionExpression,
  IfConditionSass,
  IfExpression,
  IfExpressionClause,
  StringExpression,
  VariableExpression,
} from '../..';
import * as utils from '../../../test/utils';

describe('an if() entry', () => {
  let node: IfExpressionClause;
  beforeEach(
    () =>
      void (node = new IfExpressionClause({
        condition: {variableName: 'foo'},
        value: {text: 'bar'},
      })),
  );

  describe('with a condition', () => {
    function describeNode(
      description: string,
      create: () => IfExpressionClause,
    ): void {
      describe(description, () => {
        beforeEach(() => (node = create()));

        it('has a sassType', () =>
          expect(node.sassType.toString()).toBe('if-expression-clause'));

        it('has a condition', () =>
          expect(node).toHaveNode('condition', 'sass($foo)'));

        it('has a value', () =>
          expect(node).toHaveStringExpression('value', 'bar'));
      });
    }

    describeNode(
      'parsed',
      () =>
        (utils.parseExpression('if(sass($foo): bar)') as IfExpression).nodes[0],
    );

    describe('constructed manually', () => {
      describe('with an array', () => {
        describeNode(
          'with a Condition and an Expression',
          () =>
            new IfExpressionClause([
              new IfConditionSass({variableName: 'foo'}),
              new StringExpression({text: 'bar'}),
            ]),
        );

        describeNode(
          'with two Expressions',
          () =>
            new IfExpressionClause([
              new VariableExpression({variableName: 'foo'}),
              new StringExpression({text: 'bar'}),
            ]),
        );

        describeNode(
          'with an IfConditionExpressionProps and an ExpressionProps',
          () =>
            new IfExpressionClause([
              {expression: {variableName: 'foo'}},
              {text: 'bar'},
            ]),
        );

        describeNode(
          'with two ExpressionProps',
          () => new IfExpressionClause([{variableName: 'foo'}, {text: 'bar'}]),
        );
      });

      describe('with an object', () => {
        describeNode(
          'with a Condition and an Expression',
          () =>
            new IfExpressionClause({
              condition: new IfConditionSass({variableName: 'foo'}),
              value: new StringExpression({text: 'bar'}),
            }),
        );

        describeNode(
          'with two Expressions',
          () =>
            new IfExpressionClause({
              condition: new VariableExpression({variableName: 'foo'}),
              value: new StringExpression({text: 'bar'}),
            }),
        );

        describeNode(
          'with an IfConditionExpressionProps and an ExpressionProps',
          () =>
            new IfExpressionClause({
              condition: {expression: {variableName: 'foo'}},
              value: {text: 'bar'},
            }),
        );

        describeNode(
          'with ExpressionProps',
          () =>
            new IfExpressionClause({
              condition: {variableName: 'foo'},
              value: {text: 'bar'},
            }),
        );
      });
    });
  });

  describe('with else', () => {
    function describeNode(
      description: string,
      create: () => IfExpressionClause,
    ): void {
      describe(description, () => {
        beforeEach(() => (node = create()));

        it('has a sassType', () =>
          expect(node.sassType.toString()).toBe('if-expression-clause'));

        it('has else', () => expect(node.condition).toBe('else'));

        it('has a value', () =>
          expect(node).toHaveStringExpression('value', 'foo'));
      });
    }

    describeNode(
      'parsed',
      () => (utils.parseExpression('if(else: foo)') as IfExpression).nodes[0],
    );

    describe('constructed manually', () => {
      describe('with an array', () => {
        describeNode(
          'with an Expression',
          () =>
            new IfExpressionClause([
              'else',
              new StringExpression({text: 'foo'}),
            ]),
        );

        describeNode(
          'with an ExpressionProps',
          () => new IfExpressionClause(['else', {text: 'foo'}]),
        );
      });

      describe('with an object', () => {
        describeNode(
          'with an Expression',
          () =>
            new IfExpressionClause({
              condition: 'else',
              value: new StringExpression({text: 'foo'}),
            }),
        );

        describeNode(
          'with ExpressionProps',
          () =>
            new IfExpressionClause({condition: 'else', value: {text: 'foo'}}),
        );
      });
    });
  });

  describe('assigned a new condition', () => {
    it('IfConditionExpression', () => {
      const old = node.condition;
      const condition = new IfConditionSass({variableName: 'baz'});
      node.condition = condition;
      expect((old as IfConditionExpression).parent).toBeUndefined();
      expect(node.condition).toBe(condition);
      expect(node).toHaveNode('condition', 'sass($baz)');
    });

    it('IfConditionExpressionProps', () => {
      const old = node.condition;
      node.condition = {expression: {variableName: 'baz'}};
      expect((old as IfConditionExpression).parent).toBeUndefined();
      expect(node).toHaveNode('condition', 'sass($baz)');
    });

    it('Expression', () => {
      const old = node.condition;
      const condition = new VariableExpression({variableName: 'baz'});
      node.condition = condition;
      expect((old as IfConditionExpression).parent).toBeUndefined();
      expect((node.condition as IfConditionSass).expression).toBe(condition);
      expect(node).toHaveNode('condition', 'sass($baz)');
    });

    it('ExpressionProps', () => {
      const old = node.condition;
      node.condition = {variableName: 'baz'};
      expect((old as IfConditionExpression).parent).toBeUndefined();
      expect(node).toHaveNode('condition', 'sass($baz)');
    });
  });

  describe('assigned a new value', () => {
    it('Expression', () => {
      const old = node.value;
      const value = new StringExpression({text: 'baz'});
      node.value = value;
      expect(old.parent).toBeUndefined();
      expect(node.value).toBe(value);
      expect(node).toHaveStringExpression('value', 'baz');
    });

    it('ExpressionProps', () => {
      const old = node.value;
      node.value = {text: 'baz'};
      expect(old.parent).toBeUndefined();
      expect(node).toHaveStringExpression('value', 'baz');
    });
  });

  describe('stringifies', () => {
    describe('to SCSS', () => {
      describe('with a condition', () => {
        beforeEach(() => {
          node = new IfExpressionClause({
            condition: {variableName: 'foo'},
            value: {text: 'bar'},
          });
        });

        it('with default raws', () =>
          expect(node.toString()).toBe('sass($foo): bar'));

        it('ignores else', () => {
          node.raws.else = 'ELSE';
          expect(node.toString()).toBe('sass($foo): bar');
        });

        // raws.before is only used as part of a IfExpression
        it('ignores before', () => {
          node.raws.before = '/**/';
          expect(node.toString()).toBe('sass($foo): bar');
        });

        it('with between', () => {
          node.raws.between = ' :';
          expect(node.toString()).toBe('sass($foo) :bar');
        });

        it('ignores after', () => {
          node.raws.after = '/**/';
          expect(node.toString()).toBe('sass($foo): bar');
        });
      });

      describe('with else', () => {
        beforeEach(() => {
          node = new IfExpressionClause({
            condition: 'else',
            value: {text: 'bar'},
          });
        });

        it('with default raws', () =>
          expect(node.toString()).toBe('else: bar'));

        it('with else', () => {
          node.raws.else = 'ELSE';
          expect(node.toString()).toBe('ELSE: bar');
        });

        // raws.before is only used as part of a IfExpression
        it('ignores before', () => {
          node.raws.before = '/**/';
          expect(node.toString()).toBe('else: bar');
        });

        it('with between', () => {
          node.raws.between = ' :';
          expect(node.toString()).toBe('else :bar');
        });

        it('ignores after', () => {
          node.raws.after = '/**/';
          expect(node.toString()).toBe('else: bar');
        });
      });
    });
  });

  describe('clone()', () => {
    let original: IfExpressionClause;
    beforeEach(() => {
      original = (utils.parseExpression('if(sass($foo) : bar)') as IfExpression)
        .nodes[0];
    });

    describe('with no overrides', () => {
      let clone: IfExpressionClause;
      beforeEach(() => void (clone = original.clone()));

      describe('has the same properties:', () => {
        it('key', () => expect(clone).toHaveNode('condition', 'sass($foo)'));

        it('value', () => expect(clone).toHaveStringExpression('value', 'bar'));
      });

      describe('creates a new', () => {
        it('self', () => expect(clone).not.toBe(original));

        for (const attr of ['condition', 'value', 'raws'] as const) {
          it(attr, () => expect(clone[attr]).not.toBe(original[attr]));
        }
      });
    });

    describe('overrides', () => {
      describe('raws', () => {
        it('defined', () =>
          expect(original.clone({raws: {before: '  '}}).raws).toEqual({
            before: '  ',
          }));

        it('undefined', () =>
          expect(original.clone({raws: undefined}).raws).toEqual({
            after: '',
            before: '',
            between: ' : ',
            else: undefined,
          }));
      });

      describe('condition', () => {
        it('defined', () =>
          expect(original.clone({condition: {variableName: 'baz'}})).toHaveNode(
            'condition',
            'sass($baz)',
          ));

        it('undefined', () =>
          expect(original.clone({condition: undefined})).toHaveNode(
            'condition',
            'sass($foo)',
          ));
      });

      describe('value', () => {
        it('defined', () =>
          expect(original.clone({value: {text: 'baz'}})).toHaveStringExpression(
            'value',
            'baz',
          ));

        it('undefined', () =>
          expect(original.clone({value: undefined})).toHaveStringExpression(
            'value',
            'bar',
          ));
      });
    });
  });

  describe('raws', () => {
    testIfClauseRaws('else', 'if(ElSe: bar)');

    describe('before', () => {
      describe('condition', () => {
        testIfClauseRaws('first clause', 'if(  sass($foo): bar)');

        testIfClauseRaws(
          'middle clause',
          'if(sass($foo): bar;  sass($baz): bang)',
          1,
        );
      });

      describe('else', () => {
        testIfClauseRaws('first clause', 'if(  else: bar)');

        testIfClauseRaws(
          'middle clause',
          'if(sass($foo): bar;  else: bang)',
          1,
        );
      });
    });

    describe('between', () => {
      testIfClauseRaws('condition', 'if(sass($foo) : bar)');
      testIfClauseRaws('else', 'if(else : bar)');
    });

    describe('after', () => {
      testIfClauseRaws(
        'middle clause',
        'if(sass($foo): bar  ; sass($baz): bang)',
        1,
      );

      testIfClauseRaws('last clause', 'if(sass($foo): bar  )');
    });
  });

  describe('toJSON', () => {
    it('with condition', () =>
      expect(
        (utils.parseExpression('if(sass($foo): bar)') as IfExpression).nodes[0],
      ).toMatchSnapshot());

    it('with else', () =>
      expect(
        (utils.parseExpression('if(else: foo)') as IfExpression).nodes[0],
      ).toMatchSnapshot());
  });
});

/** Declares a snapshot test named {@link title} for {@link source}'s raws. */
export function testIfClauseRaws(
  title: string,
  source: string,
  index?: number,
): void {
  it(`${title}: <${source}>`, () =>
    expect(
      (utils.parseExpression(source) as IfExpression).nodes[index ?? 0].raws,
    ).toMatchSnapshot());
}
