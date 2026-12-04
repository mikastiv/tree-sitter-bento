(module_declaration name: (_) @name) @definition.module

(function_declaration
  name: (_) @name
  parameters: (parameters . [(line_comment) (block_comment)]* . (parameter name: "self"))) @definition.method

(function_declaration
  name: (_) @name
  parameters: [
    (parameters "(" . [(line_comment) (block_comment)]* . ")")
    (parameters . [(line_comment) (block_comment)]* . (parameter !name))
    (parameters . [(line_comment) (block_comment)]* . (parameter name: [(identifier) (qualified_identifier)]))
  ]) @definition.function

[
  (struct_declaration "struct" name: (_) @name) @definition.struct
  (struct_declaration "feature" name: (_) @name) @definition.interface
  (enum_declaration name: (_) @name) @definition.enum
  (enumerator name: (_) @name) @definition.enum_variant
  (domain_declaration name: (_) @name) @definition.type
  (type_alias name: (_) @name) @definition.type
  (field_declaration name: (_) @name) @definition.field
  (source_file (constant_declaration name: (_) @name) @definition.constant)
]

[
  (call_expression function: [(identifier) (qualified_identifier)] @name)
  (call_expression function: (member_expression member: [(identifier) (qualified_identifier) (memory_space)] @name))
  (call_expression function: (specialization_expression name: (_) @name))
] @reference.call
