(function_declaration
  body: (block
    "{"
    _* @function.inside
    "}")) @function.around

(function_declaration !body) @function.around

(parameters
  ((parameter) @parameter.inside . ","? @parameter.around) @parameter.around)

(arguments
  ((_) @parameter.inside . ","? @parameter.around) @parameter.around
  (#not-match? @parameter.inside "^/[/*]"))

(struct_declaration
  (struct_body
    "{"
    _* @class.inside
    "}")) @class.around

[
  (enum_declaration
    "{"
    _* @class.inside
    "}")
  (domain_declaration
    "{"
    _* @class.inside
    "}")
  (type_alias type: (_) @class.inside)
] @class.around

(line_comment)+ @comment.around
(block_comment) @comment.around
