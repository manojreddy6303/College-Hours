const fs = require('fs');
const path = require('path');

const dir = 'src/pages/shared';
const files = fs.readdirSync(dir);

files.forEach(file => {
  if (!file.endsWith('.jsx')) return;
  const filePath = path.join(dir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  
  const needsWhere = content.includes('where(');
  const needsOrderBy = content.includes('orderBy(');
  
  if (needsWhere || needsOrderBy) {
    // Find the firestore import line
    const match = content.match(/import\s*\{([^}]+)\}\s*from\s*['"]firebase\/firestore['"]/);
    if (match) {
      let imports = match[1].split(',').map(i => i.trim());
      if (needsWhere && !imports.includes('where')) imports.push('where');
      if (needsOrderBy && !imports.includes('orderBy')) imports.push('orderBy');
      
      const newImport = `import { ${imports.join(', ')} } from 'firebase/firestore'`;
      content = content.replace(match[0], newImport);
      fs.writeFileSync(filePath, content);
      console.log(`Fixed imports in ${file}`);
    }
  }
});
