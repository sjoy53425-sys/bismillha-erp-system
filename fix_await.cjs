const fs = require('fs');
let code = fs.readFileSync('src/db/dataStore.ts', 'utf-8');

// Find all `public static \w+\(` that contain `await FirestoreSync.` and add `async` if missing
code = code.replace(/public static (\w+)\(([^)]*)\)([:\s\w<>]*) \{([^}]*await FirestoreSync\.[^]*?)\n  \}/g, (match, name, args, ret, body) => {
  return `public static async ${name}(${args})${ret} {${body}\n  }`;
});

// Since the regex might not match correctly because of nested brackets, let's just do a simpler approach:
// Just match `public static ` and if the function body contains `await`, make it `async`.
const lines = code.split('\n');
let insideFunc = null;
let braceCount = 0;
let funcStartLine = -1;

for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('public static ') && !lines[i].includes('public static async ')) {
    insideFunc = true;
    braceCount = 0;
    funcStartLine = i;
  }
  
  if (insideFunc) {
    if (lines[i].includes('{')) braceCount += (lines[i].match(/\{/g) || []).length;
    if (lines[i].includes('}')) braceCount -= (lines[i].match(/\}/g) || []).length;
    
    if (lines[i].includes('await FirestoreSync')) {
      lines[funcStartLine] = lines[funcStartLine].replace('public static ', 'public static async ');
    }
    
    if (braceCount === 0 && !lines[i].includes('public static ')) {
       insideFunc = false;
    }
  }
}

fs.writeFileSync('src/db/dataStore.ts', lines.join('\n'));
