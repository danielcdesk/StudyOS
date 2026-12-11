// Extrai matérias e assuntos do texto de um edital. Funções puras, sem DOM e sem rede.
// Entrada: linhas {text,page,x0,x1} (ou texto puro). Saída: {roles,groups,stats} — ver analyze().
(function(root){
  const CATEGORY=/^(?:m[óo]dulo\s+[ivx\d]+\s*[-–—:]\s*)?(?:prova\s+[ivx\d]+\s*[-–—:]\s*)?(?:conhecimentos|conte[úu]dos?)\s+(b[áa]sicos?|gerais|t[ée]cnico-pedag[óo]gicos|comu(?:m|ns)|espec[íi]ficos?|complementares|pedag[óo]gicos|espec[íi]alizados)(?:\s+e\s+\S+)?/i;
  const SECTION=/(conte[úu]dos?\s+program[áa]ticos?|objetos?\s+de\s+avalia[çc][ãa]o|programas?\s+das\s+(?:provas|mat[ée]rias|disciplinas)|conte[úu]dos?\s+das\s+provas)/i;
  const ROLE_PREFIX=/^(cargos?|empregos?|fun[çc](?:[ãa]o|[õo]es)|perfil|especialidades?)\b\s*(\d{1,3})?\s*[:–—-]\s*/i;
  const ROLE_WORD=/\b(analista|t[ée]cnico|auditor|inspetor|agente|assistente|auxiliar|advogado|procurador|professor|m[ée]dico|enfermeiro|engenheiro|contador|escritur[áa]rio|oficial|delegado|escriv[ãa]o|investigador|perito|policial|soldado|especialista|fiscal|guarda|motorista|operador|psic[óo]logo|arquiteto|jornalista|bibliotec[áa]rio|odont[óo]logo|dentista|farmac[êe]utico|nutricionista|fisioterapeuta|veterin[áa]rio|pedagogo|secret[áa]rio)(?:es|as|s|a)?(?![A-Za-zÀ-ÿ])/i;
  // Nomes de matéria que aparecem em caixa normal; em caixa alta qualquer título é aceito.
  const KNOWN_SUBJECT=/^(l[íi]ngua\s|portugu[êe]s|matem[áa]tica|racioc[íi]nio|no[çc][õo]es\s+(?:b[áa]sicas\s+)?(?:de|sobre)\s+(?:inform|direito|administra|legisla|arquiv|log[íi]s|or[çc]a|l[óo]gica|[ée]tica|contab|economia|estat|gest[ãa]o|cidad|seguran[çc]a|tecnolog|finan|licita|recursos|log)|direito\s|inform[áa]tica|legisla[çc][ãa]o(?:\s|$)|hist[óo]ria|geografia|atualidades|f[íi]sica|qu[íi]mica|biologia|filosofia|sociologia|reda[çc][ãa]o|ingl[êe]s|espanhol|[ée]tica|administra[çc][ãa]o\s|contabilidade|economia|estat[íi]stica|arquivologia|auditoria|conhecimentos\s+(?:gerais|espec[íi]ficos|pedag[óo]gicos|b[áa]sicos)|pol[íi]tica[s]?\s+p[úu]blica|finan[çc]as\s|tecnologia\s+da\s+informa|sa[úu]de\s+p[úu]blica|regimento\s+interno|literatura|artes?$|educa[çc][ãa]o\s+f[íi]sica)/i;
  const LOWER=new Set(['a','à','às','ao','aos','as','o','os','e','ou','de','da','das','do','dos','em','na','nas','no','nos','com','sem','para','por','pela','pelas','pelo','pelos','sobre','entre','um','uma','lato','stricto']);
  const ACRONYM=/^(?:(?=[IVXL])(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})|TI|TIC|SUS|CLT|LGPD|ECA|LDB|LOA|LDO|PPA|MVM|CVM|TCU|CGU|STF|STJ|CSJT|PCASP|MCASP|CFC|NBC|NBR|ISO|IEC|ABNT|PNE|BNCC|PCD|ETA|ETE|AM|FM|TST|TSE|TRT|TRE|TRF|TJ|CNJ|CNMP|MPU|INSS|SQL|BI|RH|PEB|CNH|AFO|LINDB|CTN|CF|CP|CPC|CPP|DF|SP|RJ|MG|RS|PR|SC|BA|PE|CE|GO|MS|MT|PA|AM|ES)$/;
  const norm=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const squeeze=value=>String(value||'').replace(/\s+/g,' ').trim();

  // Alguns PDFs (fontes Calibri/Carlito) perdem a ligadura "ti"/"ft" e devolvem um caractere nulo no lugar.
  function repairText(value){
    return String(value||'')
      .replace(/h\u0000ps?(?=\s*:)/g,'https').replace(/\u0000(?=w)/g,'ft').replace(/(so)\u0000(?=[\s).,;:]|$)/gi,'$1ft').replace(/(let|jit|twit)\u0000(?=er)/gi,'$1tt').replace(/(jit?|let?|twit?)\u0000(?=ers?(?![a-zà-ÿ]))/gi,'$1tt')
      .replace(/(super|bene|edi|arti|sacri|(?:^|[^a-zà-ÿ])o)\u0000(?=ci)/gi,'$1fí').replace(/(di)\u0000(?=c(?:il|eis))/gi,'$1fí').replace(/\u0000(?=sic[ao])/g,'fí')
      .replace(/\u0000(?=s\u0000c|tul(?!ar)|pic|ve(?:l|is)(?![a-zà-ÿ])|cul[ao]s?(?![a-zà-ÿ])|ci[ao]s?(?![a-zà-ÿ]))/g,'tí').replace(/\u0000/g,'ti')
      .replace(/\ufb01/g,'fi').replace(/\ufb02/g,'fl').replace(/[\u2010\u2011\u00ad]/g,'-').replace(/\u00a0/g,' ')
      .replace(/[\u0001-\u0008\u000b-\u001f]/g,'');
  }

  function isUpper(value){
    const letters=String(value).replace(/[^A-Za-zÀ-ÿ]/g,'');if(letters.length<3)return false;
    const upper=letters.replace(/[^A-ZÀ-ÖØ-Þ]/g,'').length;return upper/letters.length>=.85;
  }

  // Também conserta nomes mistos, como "Área ADMINISTRATIVA", sem mexer em siglas.
  function titleCase(value){
    const text=squeeze(value),whole=isUpper(text);
    return text.split(' ').map((word,index)=>{
      const core=word.replace(/[^\wÀ-ÿ]/g,''),vowels=core.replace(/[^AEIOUÀ-Ü]/g,'').length;
      if(!whole&&index&&/^(?:D[AEO]S?|E|EM|N[AO]S?)$/.test(core))return word.toLocaleLowerCase('pt-BR');
      if(!whole&&!(isUpper(core)&&(core.length>=6||(core.length>=4&&vowels/core.length>=.4&&!ACRONYM.test(core)))))return word;
      if((ACRONYM.test(core)||/^\([A-Z]{2,4}\)[.,]?$/.test(word))&&!LOWER.has(core.toLowerCase()))return word;
      if(core.length>=2&&core.length<=7&&/^[A-ZÇ]+$/.test(core)&&!/[AEIOU]/.test(core))return word;
      const lower=word.toLocaleLowerCase('pt-BR');
      if(/^n[º°]$/.test(lower))return lower;
      if(index&&LOWER.has(lower.replace(/[^\wÀ-ÿ]/g,'')))return lower;
      return lower.replace(/(^|[-/(“"])([a-zà-ÿ])/g,(_,before,letter)=>before+letter.toLocaleUpperCase('pt-BR'));
    }).join(' ');
  }

  function toLines(input){
    const raw=typeof input==='string'?input.split(/\r\n?|\n/).map(text=>({text})):(input||[]);
    return raw.map(line=>({...line,text:squeeze(repairText(line.text))})).filter(line=>line.text);
  }

  // Remove número de página e cabeçalho/rodapé repetido.
  function cleanLines(lines){
    const pages=new Map();lines.forEach((line,index)=>{if(line.page===undefined)return;if(!pages.has(line.page))pages.set(line.page,[]);pages.get(line.page).push(index)});
    const repeated=new Map();
    pages.forEach(indexes=>{const edge=new Set([...indexes.slice(0,3),...indexes.slice(-3)].map(index=>norm(lines[index].text).replace(/\d+/g,'#')));edge.forEach(key=>repeated.set(key,(repeated.get(key)||0)+1))});
    const limit=Math.max(4,pages.size*.4),drop=new Set();
    pages.forEach(indexes=>[...indexes.slice(0,3),...indexes.slice(-3)].forEach(index=>{const key=norm(lines[index].text).replace(/\d+/g,'#');if(key&&repeated.get(key)>=limit)drop.add(index)}));
    return lines.filter((line,index)=>!drop.has(index)&&/[A-Za-zÀ-ÿ0-9]/.test(line.text)&&!/pelo c[óo]digo \d{10,}|documento assinado digitalmente|institui a infraestrutura de chaves p[úu]blicas|verificado no endere[çc]o eletr[ôo]nico/i.test(line.text)&&!(/^bloco\s+(?:[ivx]+|\d{1,2})(?:\s*[:–—-].*)?$/i.test(line.text)&&isUpper(line.text)&&line.text.length<90)&&!/^(?:p[áa]g(?:ina)?\.?\s*)?\d{1,4}(?:\s*(?:de|\/)\s*\d{1,4})?$/i.test(line.text));
  }

  const headingEnd=line=>/^anexo\s+(?:[ivxlc]+|\d+)\b/i.test(line)&&line.length<140&&!SECTION.test(line)&&(isUpper(line.split(/[-–—:]/)[0])||/^Anexo\s+[IVXLC]+$/.test(line));
  const clauseEnd=line=>/^\d{1,2}\.?\s*[-–—]?\s*(?:d[aoe]s?)\s/i.test(line)&&isUpper(line)&&!SECTION.test(line)&&!/conhecimentos/i.test(line);

  // Editais sem dois-pontos (Idecan e outros): o título fica sozinho, em caixa alta, entre um ponto final e um texto comum.
  function bareAt(lines,index){
    const text=lines[index].text,previous=lines[index-1]?.text;
    const heading=value=>isUpper(value)&&value.length<110&&/^[A-ZÀ-Þ]/.test(value)&&!/[:;,]|\.$/.test(value)&&(value.match(/\(/g)||[]).length===(value.match(/\)/g)||[]).length;
    if(!heading(text)||CATEGORY.test(text)||STANDARD.test(text)||(previous&&!/[.;:]$/.test(previous)&&!isUpper(previous)&&!CATEGORY.test(previous)))return null;
    let name=text,next=index+1;while(next<lines.length&&next-index<3&&heading(lines[next].text)&&!CATEGORY.test(lines[next].text)){name+=' '+lines[next].text;next++}
    if(next>=lines.length||isUpper(lines[next].text))return null;
    return{name,rest:'',next};
  }

  // Acha o trecho do conteúdo programático: entre os títulos candidatos, o que rende mais matérias.
  function findSection(lines){
    let best=null;
    lines.forEach((line,index)=>{
      const text=line.text,anchor=SECTION.test(text)&&text.length<130&&(isUpper(text)||/^(?:anexo|\d{0,2}\.?\s*(?:d[oa]s?\s+)?(?:conte|objeto|programa))/i.test(text));
      if(!anchor)return;
      let end=lines.length,score=0;
      for(let cursor=index+1;cursor<lines.length;cursor++){
        const current=lines[cursor].text;
        if(score>0&&(headingEnd(current)||clauseEnd(current))){end=cursor;break}
        if(score===0&&cursor-index>140)break;
        if(subjectAt(lines,cursor)||bareAt(lines,cursor))score++;
      }
      if(score&&(!best||score>best.score))best={start:index+1,end,score};
    });
    return best;
  }

  // Um título em caixa alta pode ocupar várias linhas até os dois-pontos.
  function upperRun(lines,index,max=7){
    let text=lines[index].text,next=index+1;
    while(next<lines.length&&next-index<max&&!nameSplit(text)&&!/\.$/.test(text)){
      const line=lines[next].text,open=(text.match(/\(/g)||[]).length>(text.match(/\)/g)||[]).length,head=open?line.split(')')[0]:line.split(/:\s|:$/)[0];
      if(!isUpper(head)&&!(open&&/^[^a-zà-ÿ]*\)/.test(line)))break;
      if(!open&&(CATEGORY.test(line)||ROLE_PREFIX.test(line)||/^\d{1,2}\s*[-–—.]\s*\D/.test(line)))break;
      text+=(/[-]$/.test(text)?'':' ')+line;next++;
    }
    return{text,next};
  }

  // Dois-pontos que fecha o nome, ignorando os que estão dentro de parênteses.
  function nameSplit(text){
    let depth=0;for(let index=0;index<text.length;index++){const char=text[index];if(char==='(')depth++;else if(char===')')depth=Math.max(0,depth-1);else if(char===':'&&!depth&&/\s|$/.test(text[index+1]||' '))return[text.slice(0,index),text.slice(index+1)]}
    return null;
  }

  const STANDARD=/^(?:abnt|nbr|nbc|iso|iec|nr|lei|decreto|resolu|portaria|s[úu]mula)\b[\s\d/nº°.-]*/i;
  // options.lastNumber: número da matéria anterior do grupo; options.upperOnly: edital que só usa títulos em caixa alta.
  function subjectAt(lines,index,options={}){
    const line=lines[index],text=line.text.replace(/^[•▪●❖➢✓*]\s*/,'');
    if(CATEGORY.test(text)&&isUpper(text.split(/[:–—-]/)[0]))return null;
    if(ROLE_PREFIX.test(text))return null;
    const axis=text.match(/^eixo(?:\s+tem[áa]tico)?\s+(?:\d{1,2}|[ivx]+)\s*[-–—:]\s*(.{4,})$/i);
    if(axis&&isUpper(axis[1])){let name=axis[1],next=index+1;while(next<lines.length&&next-index<3&&isUpper(lines[next].text)&&!/^(?:\d|eixo)/i.test(lines[next].text)){name+=' '+lines[next].text;next++}return{name,rest:'',next}}
    const numbered=text.match(/^(\d{1,2}|[IVX]{1,5})\s*[-–—.)]\s*(?!\d)(.+)$/);
    const follows=numbered&&options.lastNumber&&Number(numbered[1])===options.lastNumber+1&&numbered[2].length<=80&&/[A-ZÀ-Þ]{4}/.test(numbered[2])&&!/[:.;,]/.test(numbered[2]);
    if(numbered&&(follows||isUpper(numbered[2].split(':')[0]))&&!STANDARD.test(numbered[2])&&!ROLE_WORD.test(numbered[2].split(':')[0])){
      const parts=nameSplit(numbered[2]);const name=parts?parts[0]:numbered[2];
      if(name.length<=140&&!/[.;]$/.test(name))return{name,rest:parts?parts[1]:'',next:index+1,number:Number(numbered[1])||0};
    }
    if(options.lastNumber)return null;
    const first=text.split(/:\s|:$/)[0].replace(/\([^)]*$/,'');
    if(isUpper(first)&&!/^\d/.test(text)&&!STANDARD.test(text)){
      const run=upperRun([{...line,text},...lines.slice(index+1,index+9)],0),parts=nameSplit(run.text);
      if(parts){const bare=parts[0].replace(/\([^)]*\)/g,'').trim();if(bare.length>=3&&bare.length<=140&&!/[.;]\s/.test(bare))return{name:parts[0],rest:parts[1],next:index+run.next}}
      return null;
    }
    if(options.upperOnly)return null;
    const parts=nameSplit(text);
    if(parts&&parts[0].length<=90&&KNOWN_SUBJECT.test(parts[0])&&!/[.;]/.test(parts[0])){
      const previous=lines[index-1];
      if(!previous||/[.:;)]$/.test(previous.text)||isUpper(previous.text)||previous.page!==line.page)return{name:parts[0],rest:parts[1],next:index+1};
    }
    return null;
  }

  function roleAt(lines,index,state){
    const text=lines[index].text.replace(/^[•▪●❖➢]\s*/,''),prefix=text.match(ROLE_PREFIX);
    if(prefix&&(isUpper(text)||prefix[2]||/^cargos?/i.test(text))){
      let full=text,next=index+1;
      while(next<lines.length&&next-index<14&&!/\.$/.test(full)&&!CATEGORY.test(lines[next].text)&&isUpper(lines[next].text)&&(/[-–—:,]$/.test(full)||!ROLE_PREFIX.test(lines[next].text)&&!/:\s|:$/.test(lines[next].text))){full+=' '+lines[next].text;next++}
      return{number:prefix[2]||null,name:full.replace(ROLE_PREFIX,'').replace(/\.$/,''),list:/^(cargos|empregos|fun[çc][õo]es)/i.test(prefix[1]),next};
    }
    const field=text.match(/^(\d{1,2})\s*[-–—.]\s*[áa]rea\s*:\s*(.{3,90})$/i);
    if(field&&state.specific&&isUpper(text))return{number:field[1],name:field[2],next:index+1};
    const numbered=text.match(/^(\d{1,3})\s*[-–—.]\s*([^:]{4,160})$/);
    if(numbered&&ROLE_WORD.test(numbered[2].slice(0,40))&&!/[;.]\s/.test(numbered[2])){
      const twin=numbered[2].match(/^(.+?)\s+e\s+(\d{1,3})\s*[-–—]\s*(.+)$/);
      if(twin)return{number:numbered[1],name:twin[1],also:{number:twin[2],name:twin[3]},next:index+1};
      return{number:numbered[1],name:numbered[2].replace(/[,.]$/,'').replace(/\s+e$/,''),next:index+1};
    }
    // Vunesp: o nome do cargo fica sozinho em caixa alta antes de "Conhecimentos Específicos: …".
    if(state.specific&&isUpper(text)&&/^[A-ZÀ-Þ]/.test(text)&&!/:/.test(text)&&text.length<150&&!subjectAt(lines,index)){
      const run=upperRun(lines,index,4),after=lines[run.next];
      if(after&&(/^conhecimentos\s+espec[íi]ficos\s*:/i.test(after.text)&&!isUpper(after.text.slice(0,25))||subjectAt(lines,run.next)))return{number:null,name:run.text,next:run.next};
    }
    return null;
  }

  const LEVELS=[['fundamental',/fundamental/i],['médio',/m[ée]dio|t[ée]cnico/i],['superior',/superior/i]];
  const levelsIn=text=>/n[íi]vel|ensino|escolaridade/i.test(text)?LEVELS.filter(([,test])=>test.test(text)).map(([name])=>name):[];

  function categoryAt(lines,index){
    let text=lines[index].text.replace(/^[•▪●❖➢]\s*/,''),next=index+1;const match=text.match(CATEGORY);
    if(!match||text.length>190)return null;
    if(isUpper(text)&&/(?:\s(?:E|DE|DOS?|DAS?|AOS?|OU)|[,/–—-])$/.test(text)&&lines[next]&&isUpper(lines[next].text)&&!/:/.test(lines[next].text)){text+=' '+lines[next].text;next++}
    const label=match[0],rest=text.slice(label.length).replace(/^\s*[:–—-]?\s*/,'');
    if(!isUpper(label))return/[:]/.test(text)?null:(rest?null:{name:label,rest:'',next});
    const kind=/espec/i.test(match[1])?'specific':'common',word=/^comu/i.test(match[1])?'gerais':/^conte/i.test(label)&&kind==='specific'?'específicos':match[1].toLocaleLowerCase('pt-BR');
    return{name:`Conhecimentos ${word.replace(/^./,char=>char.toLocaleUpperCase('pt-BR'))}`,kind,rest,levels:levelsIn(text),next};
  }

  function cleanRoleName(value){return titleCase(squeeze(value).replace(/\s*\((?:continua[çc][ãa]o)\)/i,'').replace(/[:;.,]$/,'')).slice(0,160)}

  function specialtyName(name){
    const parts=name.replace(/\(perfi[sl][^)]*\)/i,'').split(/\s+[–—-]\s+/).map(part=>part.replace(/^(?:especialidade|[áa]rea)\s*\d*\s*:?\s*/i,'').trim()).filter(Boolean);
    return(parts[parts.length-1]||'Conhecimentos Específicos').slice(0,120);
  }

  function scopeNote(name){
    const note=(name.match(/\(([^()]*\b(?:exceto|somente|apenas|comum|para)\b[^()]*)\)?/i)||[])[1]||'';
    return{name:squeeze(note?name.replace(/\([^()]*\b(?:exceto|somente|apenas|comum|para)\b[^()]*\)?/i,''):name),note:squeeze(note)};
  }

  const ABBREVIATION=/(?:^|[\s(])(?:n|nº|n\.º|art|arts|inc|al|dec|res|prof|dr|dra|sr|sra|ex|etc|p|pág|v|vol|cf|séc|av|obs|ed|i\.e|p\.ex)$/i;
  function sentences(text){
    const result=[];let start=0,depth=0;
    for(let index=0;index<text.length;index++){
      const char=text[index];if(char==='(')depth++;else if(char===')')depth=Math.max(0,depth-1);
      if(char!=='.'||depth)continue;
      const before=text.slice(start,index),after=text.slice(index+1);
      if(after&&!/^\s/.test(after))continue;
      if(ABBREVIATION.test(before)&&!(/etc$/i.test(before)&&/^\s+[A-ZÀ-Þ]/.test(after)))continue;
      if(/^\s+[a-zà-ÿ]/.test(after)||/(?:^|\s)\d{1,2}$/.test(before)&&/^\s+\d/.test(after))continue;
      result.push(before);start=index+1;
    }
    result.push(text.slice(start));return result.map(squeeze).filter(Boolean);
  }

  // Numeração no estilo "1 Tema. 1.1 Subtema. 2 Tema": só aceita números que seguem a sequência.
  function numberedTopics(text){
    const marker=/(^|[\s.;:)])(\d{1,2}(?:\.\d{1,2}){0,4})\.?\s+(?=["“'(]?[A-ZÀ-Þ0-9])/g,marks=[];let match,top=0,last=[];
    while((match=marker.exec(text))){
      const parts=match[2].split('.').map(Number),at=match.index+match[1].length,before=text.slice(0,at).trimEnd();
      if(/(?:^|[\s(])(?:n[ºo°]?\.?|art\.?|arts\.?|lei|decreto|item|itens|cap[íi]tulos?|t[íi]tulo|windows|office|word|excel|anexo|resolu[çc][ãa]o|vers[ãa]o|e|a)$/i.test(before)&&!/[.;:)]$/.test(before))continue;
      const valid=parts.length===1?(parts[0]===top+1||(top===0&&parts[0]===1)||(parts[0]===top+2&&/[.;]$/.test(before))):(parts[0]===top&&(last.length<parts.length?parts[parts.length-1]<=2:true));
      if(!valid)continue;
      if(parts.length===1)top=parts[0];last=parts;marks.push({level:parts.length,at,from:marker.lastIndex});marker.lastIndex=Math.max(marker.lastIndex,at+1);
    }
    if(marks.length<2||marks[0].at>3)return null;
    return marks.map((mark,index)=>({level:mark.level,text:text.slice(mark.from,index+1<marks.length?marks[index+1].at:undefined)}));
  }

  const tidy=value=>{
    let text=squeeze(value).replace(/\s*(?:dispon[íi]vel em:?)?\s*https?\s*:\s*\/\/\S.*$/i,'').replace(/^[\s.;:,•▪●❖➢–—-]+|[\s.;:,–—-]+$/g,'').replace(/\s+([,.;:)])/g,'$1');
    if(text.length>12&&isUpper(text))text=titleCase(text);
    if(text)text=text[0].toLocaleUpperCase('pt-BR')+text.slice(1);return text;
  };
  const shorten=(text,max=180)=>text.length<=max?text:text.slice(0,max-1).replace(/\s+\S*$/,'').replace(/[,;:]$/,'')+'…';

  // Separa por ponto e vírgula, sem quebrar o que está entre parênteses.
  function splitPieces(text){
    const items=[];let depth=0,start=0;
    for(let index=0;index<text.length;index++){const char=text[index];if(char==='(')depth++;else if(char===')')depth=Math.max(0,depth-1);else if(char===';'&&!depth){items.push(text.slice(start,index));start=index+1}}
    items.push(text.slice(start));return items;
  }
  // "Lei nº 13.105/2015 e suas alterações (Código de Processo Civil)" vira "Código de Processo Civil" ao prefixar subtópicos.
  const parentLabel=text=>{const law=text.match(/^(?:lei|decreto)[^(]*\(([^()]{4,60})\)$/i);return law?law[1]:text.length<=60?text:text.replace(/\s*\([^()]*\)\s*$/,'')};

  // Devolve {main,detailed}: lista enxuta e lista com os subtópicos.
  function splitTopics(raw){
    const text=squeeze(raw).replace(/(?:dispon[íi]vel em\s*:?\s*)?https?\s*:\s*\/\/\S+(?:\s+\S*\.pdf\b)?/gi,' ').replace(/([A-Za-zÀ-ÿ])-\s+(?=[A-Za-zÀ-ÿ])/g,'$1-');
    const main=[],detailed=[],seenMain=new Set(),seenAll=new Set();
    const push=(list,seen,value)=>{const topic=shorten(tidy(value)),key=norm(topic);if(topic.length<2||!/[A-Za-zÀ-ÿ]{2}/.test(topic)||seen.has(key))return;seen.add(key);list.push(topic)};
    const both=value=>{push(main,seenMain,value);push(detailed,seenAll,value)};
    const numbered=numberedTopics(text);
    if(numbered){
      // O subtópico leva o nome do tópico acima, senão "Disposições gerais" perde o sentido.
      const parents=[];
      numbered.forEach(item=>{
        const value=tidy(item.text),parent=parentLabel(parents.slice(0,item.level-1).filter(Boolean).pop()||'');parents.length=item.level-1;parents[item.level-1]=value;
        if(item.level===1)push(main,seenMain,value);
        push(detailed,seenAll,item.level>1&&parent&&parent.length<=80?`${parent}: ${value}`:value);
      });
      return{main,detailed};
    }
    sentences(text).forEach(sentence=>{
      const pieces=splitPieces(sentence),capitals=pieces.slice(1).filter(piece=>/^[A-ZÀ-Þ]/.test(piece.trim())).length,parts=nameSplit(sentence);
      const named=parts&&parts[0].length<=110&&parts[0].trim().length>2&&!/\s(?:de|da|do|em|por|com|a|e|envolvendo)$/i.test(parts[0]);
      // "…; Porcentagem; Razão e proporção": o ponto e vírgula separa assuntos inteiros.
      if(!named||(/envolvendo/i.test(parts[0])&&capitals)){pieces.forEach(both);return}
      const head=tidy(parts[0]),children=splitPieces(parts[1]).map(tidy).filter(Boolean);
      push(main,seenMain,sentence.length<=110?sentence:head);
      if(children.length>1)children.forEach(child=>push(detailed,seenAll,`${head}: ${child}`));
      else push(detailed,seenAll,sentence);
    });
    return{main,detailed};
  }

  // Cesgranrio: "1 POLÍTICAS PÚBLICAS 1.1 … 2 DESAFIOS DO ESTADO 2.1 …" direto na categoria. Títulos em caixa alta viram matérias.
  function splitImplicit(subject){
    const items=numberedTopics(squeeze(subject.raw));if(!items||items.filter(item=>item.level===1).length<3)return[];
    const titles=items.filter(item=>item.level===1);
    if(titles.filter(item=>isUpper(item.text)).length<titles.length*.6)return[{name:subject.name,note:'',topics:splitTopics(subject.raw)}];
    const result=[];
    items.forEach(item=>{
      const text=tidy(item.text);
      if(item.level===1){result.push({name:titleCase(text).slice(0,120),note:'',topics:{main:[],detailed:[]}});return}
      const topics=result[result.length-1]?.topics;if(!topics||text.length<2)return;
      topics.detailed.push(shorten(text));if(item.level===2)topics.main.push(shorten(text));
    });
    return result;
  }

  function analyze(input){
    const all=cleanLines(toLines(input)),section=findSection(all),lines=section?all.slice(section.start,section.end):all;
    const upperCount=lines.filter((line,index)=>subjectAt(lines,index,{upperOnly:true})).length,mixedCount=lines.filter((line,index)=>subjectAt(lines,index)).length-upperCount,upperOnly=upperCount>=4&&upperCount>mixedCount;
    const bareHeadings=lines.map((line,index)=>bareAt(lines,index)).filter(Boolean),bareMode=bareHeadings.length>=4&&bareHeadings.length>upperCount+mixedCount,bareRoles=bareHeadings.filter(item=>ROLE_WORD.test(item.name)).length>=bareHeadings.length*.35;
    const roles=[],groups=[],state={category:'Conhecimentos Gerais',specific:false,role:null,block:null,scope:null,levels:[]};let current=null,group=null,blockCount=0;
    const addRole=(item,block)=>{const name=cleanRoleName(item.name);let found=roles.find(role=>norm(role.name)===norm(name)&&role.block===block);if(!found){found={id:`r${roles.length}`,number:item.number?String(Number(item.number)):null,name,block,levels:state.levels};roles.push(found)}return found};
    const closeGroup=()=>{group=null;current=null};
    const ensureGroup=()=>{if(!group){group={category:state.category,specific:state.specific,roleIds:state.role?[state.role.id,...(state.also?[state.also.id]:[])]:null,block:state.block,scope:state.scope,range:state.range||null,levels:state.levels,subjects:[]};groups.push(group)}return group};
    const nextHeading=index=>{for(let cursor=index;cursor<Math.min(lines.length,index+4);cursor++){if(categoryAt(lines,cursor))return'category';if(subjectAt(lines,cursor))return'subject'}return''};
    for(let index=0;index<lines.length;){
      // "CARGOS 2 A 17: PERITO CRIMINAL FEDERAL": as matérias seguintes valem só para esses cargos.
      const range=lines[index].text.match(/^(?:cargos|empregos)\s+(\d{1,3})\s+(?:a|ao|e)\s+(\d{1,3})\s*[:–—-]\s*(.*)$/i);
      if(range){closeGroup();state.role=null;state.also=null;state.specific=false;state.scope=null;state.open=false;state.range={from:Number(range[1]),to:Number(range[2]),name:norm(range[3])};index++;continue}
      const category=categoryAt(lines,index);
      if(category){
        closeGroup();if(category.kind==='specific')state.range=null;state.category=category.name;state.specific=category.kind==='specific';state.scope=null;state.levels=category.levels||[];
        state.role=null;state.also=null;
        state.open=true;index=category.next;let rest=category.rest;
        if(/\b(exceto|apenas|somente|exclusivamente)\b/i.test(rest)){
          const scope={mode:/exceto/i.test(rest)?'except':'only',numbers:[],text:rest};
          while(index<lines.length&&index-category.next<60){const line=lines[index].text,entry=line.match(/^(\d{1,3})\s*[-–—.]\s*\D/);if(entry&&!subjectAt(lines,index)){scope.numbers.push(String(Number(entry[1])));scope.text+=' '+line;index++}else if(scope.numbers.length&&!subjectAt(lines,index)&&!categoryAt(lines,index)&&!/^\d/.test(line)&&line.length<120){scope.text+=' '+line;index++}else break}
          state.scope=scope;
        }else if(state.specific&&rest&&!/^(?:para\s+)?(?:todos|cargos?\s+de|comum|dos?\s+cargos?|[aà]\s+todos)\b/i.test(rest)){
          const name=rest.replace(/^cargos?\s*[:–—-]?\s*/i,'');if(ROLE_WORD.test(name)||/perfil|[áa]rea/i.test(name)){state.role=addRole({name},state.block)}
        }
        continue;
      }
      const bare=bareMode?bareAt(lines,index):null,role=bareMode?(bare&&state.specific&&bareRoles?{number:null,name:bare.name,next:bare.next}:null):roleAt(lines,index,state);
      if(role){
        closeGroup();state.scope=null;state.range=null;
        if(nextHeading(role.next)==='category'&&(role.list||!state.specific||/^cargo/i.test(lines[index].text))){
          state.block=`b${blockCount++}`;state.category='Conhecimentos Gerais';state.specific=false;
          state.role=null;state.also=null;
          addRole({...role,name:role.name},state.block).isBlock=true;
        }else{state.role=addRole(role,state.block);state.also=role.also?addRole(role.also,state.block):null}
        index=role.next;continue;
      }
      const known=!bareMode&&!state.specific?bareAt(lines,index):null,subject=bareMode?bare:known&&KNOWN_SUBJECT.test(known.name)?known:subjectAt(lines,index,{upperOnly,lastNumber:current?.number||0});
      if(subject){
        const scoped=scopeNote(squeeze(subject.name).replace(/\s*[–—-]?\s*dispon[íi]vel em$/i,''));let name=titleCase(scoped.name);
        if(/^conhecimentos espec[íi]ficos$/i.test(name)&&state.role)name=state.role.name.length<=110?state.role.name:'Conhecimentos Específicos';
        current={name:name.slice(0,120),note:scoped.note,raw:subject.rest,number:subject.number||0};ensureGroup().subjects.push(current);index=subject.next;continue;
      }
      // Cargo sem título de matéria: o texto vai para uma matéria com o nome da especialidade.
      if(!current&&state.role&&state.specific){current={name:specialtyName(state.role.name),note:'',raw:'',number:0};ensureGroup().subjects.push(current)}
      // Texto logo abaixo do título da categoria, sem matéria: só vale se for uma lista numerada (ver splitImplicit).
      if(!current&&!state.role&&groups.length+index>0&&state.open){current={name:state.category,note:'',raw:'',number:0,implicit:true};ensureGroup().subjects.push(current)}
      if(current)current.raw+=' '+lines[index].text;
      index++;
    }
    // O título do bloco só vira cargo quando o bloco não detalha cargos individuais.
    const detailedBlocks=new Set(roles.filter(role=>!role.isBlock&&role.block).map(role=>role.block));
    const visible=roles.filter(role=>!(role.isBlock&&detailedBlocks.has(role.block))&&(role.isBlock||groups.some(item=>item.roleIds?.includes(role.id))));
    const finished=groups.map(item=>({...item,subjects:item.subjects.flatMap(subject=>subject.implicit?splitImplicit(subject):[{name:subject.name,note:subject.note,topics:splitTopics(subject.raw)}]).filter(subject=>subject.name)})).filter(item=>item.subjects.length);
    // Nível sem cargos detalhados (ex.: fundamental só com matérias comuns) também precisa poder ser escolhido.
    if(visible.some(role=>role.levels.length))for(const [level] of LEVELS)if(finished.some(item=>!item.roleIds&&item.levels.includes(level))&&!visible.some(role=>role.levels.includes(level)))visible.push({id:`n${visible.length}`,number:null,name:`Cargos de nível ${level}`,block:null,levels:[level]});
    return{found:Boolean(section),roles:visible.map(({isBlock,...role})=>({...role,isBlock:Boolean(isBlock)})),groups:finished,stats:{subjects:finished.reduce((sum,item)=>sum+item.subjects.length,0),groups:finished.length}};
  }

  function scopeApplies(scope,role){
    if(!scope||!role)return true;
    const listed=scope.numbers.length?scope.numbers.includes(role.number):norm(scope.text).includes(norm(role.name));
    return scope.mode==='except'?!listed:listed;
  }
  function rangeApplies(range,role){
    const number=Number(role.number);if(number&&(number<range.from||number>range.to))return false;
    return !range.name||/[,]|\be\b/.test(range.name)||norm(role.name).includes(range.name);
  }
  function noteApplies(note,role){
    if(!note||!role)return true;const text=norm(note),numbers=[...text.matchAll(/\b(?:cargo|emprego)s? (\d{1,3})\b/g)].map(match=>String(Number(match[1])));
    const listed=numbers.length&&role.number?numbers.includes(role.number):text.includes(norm(role.name));
    if(/\bexceto\b/.test(text))return!listed;
    if(/\b(somente|apenas)\b/.test(text)&&/\b(cargo|cargos|emprego|empregos|especialidade)\b/.test(text))return listed;
    return true;
  }

  // Matérias de um cargo: as comuns (do edital ou do bloco) mais as específicas dele.
  function forRole(result,roleId,detailed=false){
    const role=result.roles.find(item=>item.id===roleId)||null,categories=[];
    for(const group of result.groups){
      if(group.roleIds&&(!role||!group.roleIds.includes(role.id)))continue;
      if(group.block&&role&&group.block!==role.block)continue;
      if(!scopeApplies(group.scope,role))continue;
      if(group.range&&role&&!rangeApplies(group.range,role))continue;
      if(role?.levels?.length&&group.levels?.length&&!group.levels.some(level=>role.levels.includes(level)))continue;
      let category=categories.find(item=>item.name===group.category);if(!category){category={name:group.category,subjects:[]};categories.push(category)}
      for(const subject of group.subjects){
        if(!noteApplies(subject.note,role))continue;
        const topics=detailed?subject.topics.detailed:subject.topics.main,existing=category.subjects.find(item=>norm(item.name)===norm(subject.name));
        if(existing){topics.forEach(topic=>{if(!existing.topics.some(item=>norm(item)===norm(topic)))existing.topics.push(topic)});continue}
        category.subjects.push({name:subject.name,note:subject.note,topics:[...topics]});
      }
    }
    return categories.filter(item=>item.subjects.length);
  }

  const api={analyze,forRole,splitTopics,repairText,titleCase};
  root.studyosEditalParser=api;
})(typeof window!=='undefined'?window:globalThis);
