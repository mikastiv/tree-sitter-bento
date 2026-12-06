(function_declaration "fn" @context name: (_) @name) @item

(source_file
  [
    (struct_declaration ["struct" "feature"] @context name: (_) @name)
    (enum_declaration "enum" @context name: (_) @name)
    (domain_declaration "domain" @context name: (_) @name)
    (type_alias "type" @context name: (_) @name)
    (constant_declaration "const" @context name: (_) @name)
  ] @item)

(field_declaration name: (_) @name) @item
(module_declaration "module" @context name: (_) @name) @item
