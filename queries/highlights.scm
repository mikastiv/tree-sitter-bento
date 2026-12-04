; Scope reference: Shokado's official Bento TextMate grammar.
; https://github.com/shokado/shokado/blob/65aabf7f37c043a3b4500499bd8a994268862ebc/editors/vscode/syntaxes/bento.tmLanguage.json

; Comments and literals

[(line_comment) (block_comment)] @comment

((line_comment) @comment.line.documentation
  (#match? @comment.line.documentation "^///([^/]|$)"))

(string_literal) @string
(integer_literal) @constant.numeric.integer
(float_literal) @constant.numeric.float
(boolean_literal) @constant.builtin.boolean

; Keywords

["module" "import" "using" "export"] @keyword.control.import
["if" "else"] @keyword.control.conditional
["for" "in"] @keyword.control.repeat
"return" @keyword.control.return
["break" "continue" "kill" "demote"] @keyword.control

"fn" @keyword.function
["let" "const"] @keyword.storage
["struct" "enum" "domain" "feature" "type"] @keyword.storage.type
["with" "requires"] @keyword
["as" "any" "all"] @keyword.operator

(memory_space) @keyword.storage.modifier
(if_statement ["thread" "simdgroup" "workgroup"] @keyword.storage.modifier)
(for_statement ["thread" "simdgroup" "workgroup"] @keyword.storage.modifier)
(if_statement "const" @keyword.control.conditional "if")
(for_statement "const" @keyword.control.repeat)

"self" @variable.builtin

; Declarations, type names, and specializations

; More specific captures below override this default for identifiers.
(identifier) @variable

; Constant references are identifiers. Use Bento's uppercase naming
; convention as a fallback before more specific syntactic roles.
((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]*$"))

(qualified_identifier module: (identifier) @namespace)
(module_declaration name: (identifier) @namespace)
(import_declaration name: (identifier) @namespace)
(using_declaration name: (identifier) @namespace)
(module_declaration name: (qualified_identifier name: (identifier) @namespace))
(import_declaration name: (qualified_identifier name: (identifier) @namespace))
(using_declaration name: (qualified_identifier name: (identifier) @namespace))

(specialization_expression name: (identifier) @function)
(specialization_expression name: (qualified_identifier name: (identifier) @function))

[
  (struct_declaration name: [(identifier) @type (qualified_identifier name: (identifier) @type)])
  (enum_declaration name: [(identifier) @type (qualified_identifier name: (identifier) @type)])
  (domain_declaration name: [(identifier) @type (qualified_identifier name: (identifier) @type)])
  (type_alias name: [(identifier) @type (qualified_identifier name: (identifier) @type)])
  (generic_parameter name: [(identifier) @type (qualified_identifier name: (identifier) @type)])
  (named_type name: (identifier) @type)
  (named_type name: (qualified_identifier name: (identifier) @type))
  (constructor_expression type: (identifier) @type)
  (constructor_expression type: (qualified_identifier name: (identifier) @type))
  (constructor_expression type: (specialization_expression name: (identifier) @type))
  (constructor_expression
    type: (specialization_expression name: (qualified_identifier name: (identifier) @type)))
]

([
  (named_type name: (identifier) @type.builtin)
  (constructor_expression type: (identifier) @type.builtin)
  (constructor_expression type: (specialization_expression name: (identifier) @type.builtin))
 ]
 (#match? @type.builtin "^(sampler|(b(8|16|32)|[iu](8|16|32|64)|f(16|32))(x[2-4](x[2-4])?)?)$"))

(collection_type
  ["array" "table" "layer" "vector" "matrix" "image" "sampled" "texture"] @type.builtin)
(reference_type space: (identifier) @type)

(function_declaration name: [(identifier) @function (qualified_identifier name: (identifier) @function)])
(function_declaration
  name: [(identifier) @function.method (qualified_identifier name: (identifier) @function.method)]
  parameters: (parameters . [(line_comment) (block_comment)]* . (parameter name: "self")))

(parameter name: [(identifier) @variable.parameter (qualified_identifier name: (identifier) @variable.parameter)])
(context_parameter name: [(identifier) @variable.parameter (qualified_identifier name: (identifier) @variable.parameter)])
(value_parameter name: [(identifier) @variable.parameter (qualified_identifier name: (identifier) @variable.parameter)])
(count_parameter name: [(identifier) @variable.parameter (qualified_identifier name: (identifier) @variable.parameter)])

(constant_declaration name: [(identifier) @constant (qualified_identifier name: (identifier) @constant)])
(if_statement name: [(identifier) @constant (qualified_identifier name: (identifier) @constant)])
(for_clause name: [(identifier) @constant (qualified_identifier name: (identifier) @constant)])
(field_declaration name: [(identifier) @variable.other.member (qualified_identifier name: (identifier) @variable.other.member)])
(enumerator name: [(identifier) @type.enum.variant (qualified_identifier name: (identifier) @type.enum.variant)])

(binding name: [(identifier) @variable (qualified_identifier name: (identifier) @variable)])
(bit_binding name: [(identifier) @variable (qualified_identifier name: (identifier) @variable)])
(for_in_clause name: [(identifier) @variable (qualified_identifier name: (identifier) @variable)])

; Calls, member access, and attributes

(member_expression member: [(identifier) (memory_space) (swizzle)] @variable.other.member)
(member_expression member: (qualified_identifier name: (identifier) @variable.other.member))
(call_expression function: (identifier) @function)
(call_expression function: (qualified_identifier name: (identifier) @function))
(call_expression
  function: (member_expression member: [(identifier) (memory_space)] @function.method))
(call_expression
  function: (member_expression member: (qualified_identifier name: (identifier) @function.method)))

(selector name: [(identifier) (memory_space)] @type.enum.variant)
(selector name: (qualified_identifier name: (identifier) @type.enum.variant))
; Collection keys can be enum variants. Only classify keys as fields when
; the constructor has an explicit named type.
(constructor_expression
  type: [(identifier) (qualified_identifier) (specialization_expression)]
  (keyed_initializer
    key: (selector
      name: [(identifier) @variable.other.member
             (memory_space) @variable.other.member
             (qualified_identifier name: (identifier) @variable.other.member)])))

((attribute name: _ @attribute)
  (#not-match? @attribute "::"))
(attribute name: (qualified_identifier name: (identifier) @attribute))

((identifier) @variable.builtin
  (#eq? @variable.builtin "_"))

; Operators and delimiters

[
  "=" "+=" "-=" "*=" "/=" "%=" "**=" "&=" "|=" "^=" "<<=" ">>=" "&&=" "||=" "@="
  "+" "-" "*" "/" "%" "**" "&" "|" "^" "<<" ">>" "&&" "||" "!" "~"
  "==" "!=" "<=" ">=" "@"
  ".." "..=" "..<" "..."
] @operator

["." "," ":" "::" ";" "->"] @punctuation.delimiter
["(" ")" "[" "]" "{" "}" "[[" "![" "!("] @punctuation.bracket

(binary_expression operator: ["<" ">"] @operator)
(conditional_expression ["?" ":"] @operator)
(collection_type size: "?" @operator)
(bit_pack_expression ["<" ">"] @punctuation.bracket)
(bit_pattern ["<" ">"] @punctuation.bracket)
