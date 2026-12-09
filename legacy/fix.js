const fs = require('fs');
const files = ['js/auth.js', 'js/config.js', 'js/plan-selection.js', 'js/session-manager.js'];

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf-8');
    
    // Hard remove the corrupted headers
    const lines = content.split('\n');
    const goodLines = [];
    let skipping = false;
    for(let i=0; i<lines.length; i++) {
        const line = lines[i];
        if (line.includes('if (typeof window.getPathFor')) continue;
        if (line.includes('window.getPathFor = function(page) {')) { skipping = true; continue; }
        if (skipping) {
            if (line.trim() === '}') {
                // check if the NEXT line is "else {"
                if (lines[i+1] && lines[i+1].includes('else {')) {
                    skipping = true; 
                    continue;
                }
                
                // wait, let's keep skipping until we clear the whole function body
                skipping = false;
            }
            continue; 
        }
        goodLines.push(line);
    }
    
    // Add the fresh helper at the top, below the first comments
    const finalContent = goodLines.join('\n');
    const helper = window.getPathFor = function(page) {
    const isPagesDir = window.location.href.includes('/pages/');
    if (page === 'dashboard.html' || page === 'index.html' || page === 'select-plan.html') {
        // If they ask for select-plan.html specifically, send them to index.html
        const target = (page === 'select-plan.html') ? 'index.html' : page;
        return isPagesDir ? '../' + target : target;
    } else {
        return isPagesDir ? page : 'pages/' + page;
    }
};

;
    
    // Insert after the first empty line or first comment block
    let insertIndex = 0;
    while(insertIndex < goodLines.length && (goodLines[insertIndex].startsWith('//') || goodLines[insertIndex].trim() === '')) {
        insertIndex++;
    }
    
    goodLines.splice(insertIndex, 0, helper);
    
    // cleanup broken else
    const cleaned = goodLines.join('\n').replace(/\n\}\s+else\s+\{\s+return isPagesDir \? page : .*\;\s+\}\n\}/g, '');
    
    fs.writeFileSync(file, cleaned);
});
