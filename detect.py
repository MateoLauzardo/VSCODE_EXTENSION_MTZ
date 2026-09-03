import io
import sys
import json
import tokenize
import re  # looks everywhere in the string, returns the first occurrence of your pattern


# The tags we want to KEEP visible (everything else is a "plain" comment to hide).
KEEP_TAGS = ["!SECTION", "ANCHOR", "FIXME", "LINK", "NOTE",
             "REVIEW", "SECTION", "STUB", "TODO"]



# NOTE: checks comment type, if a real comment adds to array "comments"
def find_comments(source_text):
    """
    Find the REAL comments in source_text using Python's own tokenizer,
    so a '#' inside a string is never mistaken for a comment.

    Returns: a list of comment tokens.
    """
    reader = io.StringIO(source_text).readline

    # holds all the comments token found.
    comments = []

    try:
        for token in tokenize.generate_tokens(reader):
            if token.type == tokenize.COMMENT:
                comments.append(token)
    except (tokenize.TokenError, IndentationError, SyntaxError, UnicodeError):
        pass

    return comments



# NOTE: checks if comment is plain or has keep tag, if keep tag do nothing. if plain return true to hide it
def is_plain(text):
    # True  = plain comment  -> hide it
    # False = has a keep-tag -> keep it visible
    if re.search(r"\b(" + "|".join(KEEP_TAGS) + r")\b", text):
        return False
    return True


# NOTE: 
def build_result(comments):
    """
    Turn comment tokens into the JSON-ready list VS Code will consume in Stage 7.

    Why these fields? Stage 7 builds a vscode.Range, which needs a START and an
    END position, and each position is (line, character). So every entry carries
    four numbers: start line/char and end line/char.

    Offset note (TODO 2): tokenize rows are 1-based, VS Code lines are 0-based,
    so we subtract 1 from the ROW only. tokenize COLUMNS are already 0-based,
    so we leave them alone. We do the "-1" in this one place.
    """
    
    # this holds all the comments that are plain and need to be hidden 
    result = []
    
    for token in comments:
        if not is_plain(token.string):
            continue  # tagged -> keep visible -> don't hide

        
        
        start_row, start_col = token.start   # (row, col), row is 1-based -> start
        end_row, end_col = token.end # (row, col), row is 1-based -> end


        result.append({
            "startLine": start_row - 1,      # <-- the ONE offset fix
            "startChar": start_col,
            "endLine": end_row - 1,
            "endChar": end_col,
        })
    return result


if __name__ == "__main__":
    
    # NOTE -> receives the source from stdin in .JS
    # Node sends the text as UTF-8, but on Windows python decodes stdin as cp1252
    # by default. That turns bytes like 0x9d (part of chars such as "❚") into lone
    # surrogates, which then blow up inside tokenize. Read as UTF-8 to match Node.
    sys.stdin.reconfigure(encoding="utf-8")
    source_text = sys.stdin.read()

    # 2. tokenize → real comment tokens
    comments = find_comments(source_text)
    
    # 3. filter + offset + shape into dicts
    result = build_result(comments)

    # 4. print JSON to stdout
    print(json.dumps(result))
