[
  (argument_list) @indent
  (attributes) @indent
  (bit_pack_expression) @indent
  (bit_pattern) @indent
  (block) @indent
  (collection_type) @indent
  (constructor_expression) @indent
  (destructure_pattern) @indent
  (domain_declaration) @indent
  (enum_declaration) @indent
  (generic_parameters) @indent
  (index_expression) @indent
  (instance_arguments) @indent
  (parameters) @indent
  (parenthesized_expression) @indent
  (struct_body) @indent
  (tuple_type) @indent
  (type_arguments) @indent
  (with_clause) @indent
]

[
  (argument_list ")" @outdent)
  (destructure_pattern ")" @outdent)
  (instance_arguments ")" @outdent)
  (parameters ")" @outdent)
  (parenthesized_expression ")" @outdent)
  (tuple_type ")" @outdent)
  (with_clause ")" @outdent)
]

["]" "}"] @outdent

; Angle brackets also occur as comparison operators.
(bit_pack_expression ">" @outdent)
(bit_pattern ">" @outdent)
