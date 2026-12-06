/**
 * @file Bento shader language grammar
 * @author mikastiv
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

/** @param {Rule} item */
function commaList(item) {
  return optional(commaList1(item));
}

/** @param {Rule} item */
function commaList1(item) {
  return seq(item, repeat(seq(",", item)), optional(","));
}

const binaryOperators = [
  ["||"],
  ["&&"],
  ["==", "!=", "<", "<=", ">", ">="],
  ["+", "-", "|", "^"],
  ["*", "/", "%", "&", "<<", ">>"],
  ["@"],
];

const identifier = /[A-Za-z_][A-Za-z0-9_]*/;

/** @param {Rule} expr */
function binaryExpression(expr) {
  return choice(
    ...binaryOperators.map((operators, level) => prec.left(level + 3, seq(
      field("left", expr), field("operator", operators.length === 1 ? operators[0] : choice(...operators)), field("right", expr),
    ))),
    prec.right(11, seq(field("left", expr), field("operator", "**"), field("right", expr))),
  );
}

/** @param {Rule} expr */
function unaryExpression(expr) {
  return choice(
    prec.right(5, seq(field("operator", choice("any", "all")), field("operand", expr))),
    prec.right(10, seq(field("operator", choice("-", "!", "~")), field("operand", expr))),
    prec.right(12, seq(field("operator", choice("&", "*")), field("operand", expr))),
  );
}

/** @param {Rule} expr @param {Rule} type */
function castExpression(expr, type) {
  return prec.left(9, seq(field("value", expr), "as", field("type", type)));
}

/** @param {Rule} condition @param {Rule} expression */
function conditional(condition, expression) {
  return seq(
    field("condition", condition), "?", field("consequence", expression),
    ":", field("alternative", expression),
  );
}

/** @param {Rule} bound */
function range(bound) {
  return seq(
    field("start", bound),
    choice(field("operator", ".."), seq(
      field("operator", choice("..=", "..<")), field("end", bound),
    )),
  );
}

/** @param {Rule} expr @param {Rule} args */
function callExpression(expr, args) {
  return prec(13, seq(field("function", expr), field("arguments", args)));
}

/** @param {Rule} expr @param {Rule} item */
function indexExpression(expr, item) {
  return prec(13, seq(field("value", expr), "[", commaList(item), "]"));
}

/** @param {Rule} expr */
function memberExpression(expr, $) {
  return prec(13, seq(
    field("object", expr), ".", field("member", choice($._name, $.memory_space, $.swizzle)),
  ));
}

export default grammar({
  name: "bento",

  extras: $ => [/\s/, $.line_comment, $.block_comment],
  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat($._declaration),
    _declaration: $ => choice(
      $.module_declaration, $.import_declaration, $.using_declaration,
      $.function_declaration, $.constant_declaration, $._type_declaration,
    ),
    module_declaration: $ => seq(optional($._modifiers), "module", field("name", $._name), ";"),
    import_declaration: $ => seq(optional($._modifiers), "import", field("name", $._name), ";"),
    using_declaration: $ => seq(optional($._modifiers), "using", optional("module"), field("name", $._name), ";"),
    _modifiers: $ => choice(seq($.attributes, optional("export")), "export"),
    attributes: $ => seq("[[", commaList1($.attribute), "]", "]"),
    attribute: $ => seq(
      field("name", choice(
        $._name, $.memory_space, "fn", "if", "else", "for", "return", "break", "continue",
        "kill", "demote", "enum", "domain", "struct", "feature", "interface", "type", "let",
        "import", "module", "using", "with", "requires", "in", "self", "simdgroup", "true",
        "false", "any", "all",
      )),
      optional($.argument_list),
    ),

    _type_declaration: $ => choice(
      $.struct_declaration, $.enum_declaration, $.domain_declaration, $.type_alias,
    ),
    struct_declaration: $ => seq(
      optional($._modifiers), choice("struct", "feature"), field("name", $._name),
      optional($.generic_parameters),
      optional(seq("(", commaList($.value_parameter), ")")),
      optional($.requires_clause), $.struct_body,
    ),
    struct_body: $ => seq("{", commaList(choice($.field_declaration, $.embedded_type)), "}"),
    field_declaration: $ => seq(
      optional($._modifiers), field("name", $._name), ":", field("type", $._type),
      optional($.requires_clause),
    ),
    embedded_type: $ => seq(optional($._modifiers), "...", field("type", $._type)),
    enum_declaration: $ => seq(
      optional($._modifiers), "enum", field("name", $._name), optional(seq(":", field("type", $._type))),
      "{", commaList($.enumerator), "}",
    ),
    enumerator: $ => seq(optional($._modifiers), field("name", $._name), optional(seq("=", field("value", $._expression)))),
    domain_declaration: $ => seq(
      optional($._modifiers), "domain", field("name", $._name), optional(seq(":", field("type", $._type))),
      "{", commaList($._item), "}",
    ),
    type_alias: $ => seq(optional($._modifiers), "type", field("name", $._name), "=", field("type", $._type), ";"),

    function_declaration: $ => seq(
      optional($._modifiers), optional("const"), "fn", field("name", $._name),
      optional($.generic_parameters), $._signature, optional($.with_clause), optional($.requires_clause),
      choice(field("body", $.block), ";"),
    ),
    _signature: $ => seq(
      field("parameters", $.parameters),
      optional(seq("->", field("return_type", choice($._binding_type, $.tuple_type)))),
    ),
    parameters: $ => seq("(", commaList($.parameter), ")"),
    parameter: $ => seq(
      optional($._modifiers),
      optional("const"), optional(seq(field("name", choice($._name, "self")), ":")),
      field("type", $._binding_type),
    ),
    generic_parameters: $ => seq("[", commaList($.generic_parameter), "]"),
    generic_parameter: $ => seq(optional($._modifiers), field("name", $._name), optional(seq(":", field("type", $._type)))),
    value_parameter: $ => seq("const", optional($._modifiers), field("name", $._name), ":", field("type", $._type)),
    with_clause: $ => seq("with", "(", commaList($.context_parameter), ")"),
    context_parameter: $ => seq(optional(seq(optional($._modifiers), field("name", $._name), ":")), field("type", $._type)),
    requires_clause: $ => seq("requires", field("condition", $._header_expression)),

    _type: $ => choice(
      $.named_type, $.collection_type, $.function_type, $.anonymous_struct_type,
    ),
    named_type: $ => prec.right(seq(
      field("name", $._name), optional($.type_arguments), optional($.instance_arguments),
    )),
    type_arguments: $ => seq("![", commaList(choice($._type, $.memory_space)), "]"),
    instance_arguments: $ => seq("!(", commaList($._item), ")"),
    collection_type: $ => seq("[", choice(
      seq("table", ";", field("key_type", $._type)),
      seq(
        field("kind", choice("array", "layer", "vector", "matrix", "image", "sampled", "texture")),
        ";", field("size", choice($._expression, "?", $.count_parameter)),
      ),
    ), "]", field("element_type", $._type)),
    count_parameter: $ => seq("const", field("name", $._name)),
    function_type: $ => choice(
      prec.right(seq("fn", $._signature, optional($.with_clause))),
      prec.right(1, seq("const", "fn", $._signature, optional($.with_clause))),
    ),
    anonymous_struct_type: $ => seq("struct", $.struct_body),
    tuple_type: $ => seq("(", commaList($._type), ")"),
    _binding_type: $ => choice($._type, $.qualified_type, $.reference_type),
    memory_space: _ => choice("thread", "workgroup", "storage", "constant", "immediate"),
    qualified_type: $ => seq(field("space", $.memory_space), field("type", $._type)),
    reference_type: $ => seq("&", field("space", choice($.memory_space, $._name)), field("type", $._type)),

    block: $ => seq("{", repeat($._statement), "}"),
    attributed_block: $ => seq($.attributes, $.block),
    _statement: $ => choice(
      $.block, $.attributed_block, $.let_statement, $.with_statement, $.constant_declaration, $.return_statement,
      $.if_statement, $.for_statement, $.jump_statement, $.expression_statement, $._type_declaration,
    ),
    let_statement: $ => seq(optional($._modifiers), "let", $._let_binding, ";"),
    _let_binding: $ => seq(
      field("pattern", $._pattern), optional(seq("=", field("value", $._expression))),
    ),
    _pattern: $ => choice($.binding, $.destructure_pattern, $.bit_pattern),
    binding: $ => seq(field("name", $._name), optional(seq(":", field("type", $._binding_type)))),
    destructure_pattern: $ => choice(
      seq("[", commaList1(choice($._pattern, "...")), "]"),
      seq("{", commaList1(choice($._pattern, "...")), "}"),
      seq("(", commaList1(choice($._pattern, "...")), ")"),
    ),
    bit_pattern: $ => seq("<", commaList1($.bit_binding), ">"),
    bit_binding: $ => seq(field("name", $._name), ":", field("width", $._header_postfix)),
    with_statement: $ => seq(
      optional($._modifiers), "with", field("type", $._type), "=", field("value", $._expression), ";",
    ),
    constant_declaration: $ => seq(
      optional($._modifiers), "const", field("name", $._name), optional(seq(":", field("type", $._type))),
      "=", field("value", $._expression), ";",
    ),
    return_statement: $ => seq(optional($._modifiers), "return", commaList($._item), ";"),
    jump_statement: $ => seq(optional($._modifiers), choice("break", "continue", "kill", "demote"), ";"),
    expression_statement: $ => seq(optional($._modifiers), $._simple_statement, ";"),
    _simple_statement: $ => choice($._header_expression, $.assignment),
    assignment: $ => seq(
      field("left", $._header_expression), field("operator", $._assignment_operator), field("right", $._expression),
    ),
    _assignment_operator: _ => choice(
      "=", "+=", "-=", "*=", "/=", "%=", "**=", "&=", "|=", "^=", "<<=", ">>=", "&&=", "||=", "@=",
    ),

    if_statement: $ => seq(
      optional($._modifiers), optional($._control_modifier), "if",
      optional($._header_initializer), field("condition", $._header_expression),
      field("consequence", $.block), optional(seq("else", field("alternative", choice($.if_statement, $.block)))),
    ),
    for_statement: $ => seq(
      optional($._modifiers), optional($._control_modifier), "for",
      optional(choice(
        $.for_in_clause,
        $.for_clause,
        field("condition", $._header_expression),
      )), field("body", $.block),
    ),
    _control_modifier: _ => choice("const", "thread", "simdgroup", "workgroup"),
    for_in_clause: $ => seq(field("name", $._name), "in", field("iterable", $._header_expression)),
    for_clause: $ => seq(
      $._header_initializer, optional(field("condition", $._header_expression)), ";",
      optional(field("update", $._header_simple)),
    ),
    _header_initializer: $ => seq(optional(choice(
      seq("let", field("pattern", $._pattern), optional(seq("=", field("value", $._expression)))),
      seq("const", field("name", $._name), optional(seq(":", field("type", $._type))),
        "=", field("value", $._expression)),
      $._header_simple,
    )), ";"),
    _header_simple: $ => choice($._header_expression, alias($._header_assignment, $.assignment)),
    _header_assignment: $ => seq(
      field("left", $._header_expression), field("operator", $._assignment_operator),
      field("right", $._header_expression),
    ),

    _expression: $ => choice($._conditional, $.range_expression),
    _conditional: $ => choice($._infix, $.conditional_expression),
    conditional_expression: $ => prec.right(2, conditional($._infix, $._expression)),
    range_expression: $ => prec.right(1, range($._conditional)),
    _infix: $ => choice(
      $._postfix, $.binary_expression, $.unary_expression, $.cast_expression,
    ),
    _postfix: $ => choice(
      $._atom, $.bit_pack_expression, $.constructor_expression,
      $.call_expression, $.index_expression, $.member_expression,
    ),
    // Reserve ambiguous braces for the body after if, for, and requires
    // headers. Collection constructors and delimited subexpressions still
    // allow constructor braces.
    _header_expression: $ => choice($._header_conditional, alias($._header_range_expression, $.range_expression)),
    _header_conditional: $ => choice($._header_infix, alias($._header_conditional_expression, $.conditional_expression)),
    _header_conditional_expression: $ => prec.right(2, conditional($._header_infix, $._header_expression)),
    _header_range_expression: $ => prec.right(1, range($._header_conditional)),
    _header_infix: $ => choice(
      $._header_postfix,
      alias($._header_binary_expression, $.binary_expression),
      alias($._header_unary_expression, $.unary_expression),
      alias($._header_cast_expression, $.cast_expression),
    ),
    _header_postfix: $ => choice(
      $._atom,
      alias($._header_bit_pack_expression, $.bit_pack_expression),
      alias($._header_constructor_expression, $.constructor_expression),
      alias($._header_call_expression, $.call_expression),
      alias($._header_index_expression, $.index_expression),
      alias($._header_member_expression, $.member_expression),
    ),
    binary_expression: $ => binaryExpression($._infix),
    _header_binary_expression: $ => binaryExpression($._header_infix),
    unary_expression: $ => unaryExpression($._infix),
    _header_unary_expression: $ => unaryExpression($._header_infix),
    cast_expression: $ => castExpression($._infix, $._type),
    _header_cast_expression: $ => castExpression($._header_infix, $._type),
    call_expression: $ => callExpression($._postfix, $.argument_list),
    _header_call_expression: $ => callExpression($._header_postfix, $.argument_list),
    index_expression: $ => indexExpression($._postfix, $._item),
    _header_index_expression: $ => indexExpression($._header_postfix, $._item),
    member_expression: $ => memberExpression($._postfix, $),
    _header_member_expression: $ => memberExpression($._header_postfix, $),
    _atom: $ => choice(
      $._name, "self", $.specialization_expression, $.selector, $.parenthesized_expression,
      $.integer_literal, $.float_literal, $.string_literal, $.boolean_literal,
    ),
    specialization_expression: $ => prec.right(seq(
      field("name", $._name),
      choice(seq($.type_arguments, optional($.instance_arguments)), $.instance_arguments),
    )),
    selector: $ => seq(".", field("name", choice($._name, $.memory_space))),
    parenthesized_expression: $ => seq("(", $._expression, ")"),
    argument_list: $ => seq("(", commaList($._item), ")"),
    _item: $ => choice($._expression, $.spread_expression),
    spread_expression: $ => seq("...", field("value", $._expression)),
    constructor_expression: $ => prec(14, seq(
      optional(field("type", choice($._name, $.specialization_expression, $.collection_type))),
      $._constructor_body,
    )),
    // A collection type can only start a constructor in expression position.
    _header_constructor_expression: $ => prec(14, seq(field("type", $.collection_type), $._constructor_body)),
    _constructor_body: $ => seq("{", commaList(choice($._item, $.keyed_initializer)), "}"),
    keyed_initializer: $ => seq(field("key", $._expression), "=", field("value", $._expression)),
    bit_pack_expression: $ => seq("<", commaList1($.bit_field), ">"),
    bit_field: $ => seq(field("value", $._postfix), ":", field("width", $._postfix)),
    _header_bit_pack_expression: $ => seq("<", commaList1(alias($._header_bit_field, $.bit_field)), ">"),
    _header_bit_field: $ => seq(field("value", $._header_postfix), ":", field("width", $._header_postfix)),

    _name: $ => choice($.identifier, $.qualified_identifier),
    identifier: _ => identifier,
    qualified_identifier: $ => seq(field("module", $.identifier), token.immediate("::"), $._qualified_tail),
    _qualified_tail: $ => choice(
      field("name", $._qualified_segment),
      seq(field("module", $._qualified_segment), token.immediate("::"), $._qualified_tail),
    ),
    _qualified_segment: $ => alias(token.immediate(identifier), $.identifier),
    swizzle: _ => /[01][01xyzwrgba]+/,
    integer_literal: _ => token(choice(
      /[0-9][0-9_]*/,
      /0[xX]_*[0-9a-fA-F][0-9a-fA-F_]*/,
      /0[bB]_*[01][01_]*/,
      /0[oO]_*[0-7][0-7_]*/,
    )),
    float_literal: _ => token(choice(
      /[0-9][0-9_]*\.[0-9][0-9_]*([eE][+-]?[0-9][0-9_]*)?/,
      /[0-9][0-9_]*[eE][+-]?[0-9][0-9_]*/,
    )),
    string_literal: _ => /"([^"\\\r\n]|\\[^\r\n])*"/,
    boolean_literal: _ => choice("true", "false"),
    line_comment: _ => token(seq("//", /[^\n]*/)),
    block_comment: $ => seq("/*", $._block_comment_body),
    _nested_comment: $ => seq(token.immediate("/*"), $._block_comment_body),
    _block_comment_body: $ => seq(
      repeat(choice($._nested_comment, token.immediate(/[^/*]+|[/*]/))),
      token.immediate("*/"),
    ),
  },
});
