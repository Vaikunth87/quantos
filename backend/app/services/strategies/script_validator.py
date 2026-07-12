import ast


class ScriptValidationError(Exception):
    pass


FORBIDDEN = {"os", "subprocess", "sys", "shutil", "importlib", "socket", "__import__"}


def validate_script(source: str) -> None:
    try:
        tree = ast.parse(source)
    except SyntaxError as e:
        raise ScriptValidationError(f"Syntax error: {e}")

    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                if alias.name.split(".")[0] in FORBIDDEN:
                    raise ScriptValidationError(f"Forbidden import: {alias.name}")
        elif isinstance(node, ast.ImportFrom):
            if node.module and node.module.split(".")[0] in FORBIDDEN:
                raise ScriptValidationError(f"Forbidden import: {node.module}")
