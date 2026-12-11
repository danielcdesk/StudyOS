// Tela "Importar do edital": lê o PDF no próprio aparelho, mostra o que foi encontrado e importa após revisão.
(function(){
  const baseEditalSettings=settings,baseEditalBind=bind;
  const MAX_FILE=80*1024*1024,NEW_EXAM='__nova__';
  const blank=()=>({step:'start',message:'',fileName:'',progress:0,result:null,roleId:'',detailed:true,review:null,exam:'',newExam:'',paste:false,pasteText:''});
  let state=blank(),job=0;

  const plural=(count,one,many)=>`${count.toLocaleString('pt-BR')} ${count===1?one:many}`;
  const examTypes=()=>(db.settings.examTypes||[]).filter(item=>typeof item==='string'&&item.trim());

  async function readPdf(file,onProgress){
    const pdfjs=await import('./vendor/pdfjs/pdf.min.js');
    pdfjs.GlobalWorkerOptions.workerSrc=new URL('vendor/pdfjs/pdf.worker.min.js',document.baseURI).href;
    const task=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),verbosity:0,disableFontFace:true,isEvalSupported:false}),lines=[];
    try{
      const pdf=await task.promise;
      for(let number=1;number<=pdf.numPages;number++){
        const page=await pdf.getPage(number),content=await page.getTextContent();let current=null;
        for(const item of content.items){
          if(typeof item.str!=='string')continue;const y=item.transform[5];
          if(!current||Math.abs(current.y-y)>3){current={text:'',page:number,y};lines.push(current)}
          current.text+=item.str;
        }
        page.cleanup();if(onProgress(number,pdf.numPages)===false)return null;
      }
      return{lines,pages:pdf.numPages};
    }finally{await task.destroy().catch(()=>{})}
  }

  function buildReview(){
    const {result,roleId,detailed}=state;
    state.review=window.studyosEditalParser.forRole(result,roleId||null,detailed).map(category=>({name:category.name,subjects:category.subjects.map(subject=>({name:subject.name.slice(0,120),on:true,topics:subject.topics}))}));
  }

  function showResult(result){
    if(!result.stats.subjects)return fail('Não encontrei a lista de matérias neste texto. Confira se este é o edital de abertura (o conteúdo programático às vezes vem em um anexo separado) ou cole o trecho com as matérias.');
    state={...state,step:'review',result,message:'',roleId:result.roles.length===1?result.roles[0].id:'',review:null};
    if(!state.exam)state.exam=NEW_EXAM;
    if(result.roles.length<2)buildReview();
    refresh();
  }

  function fail(message){state={...blank(),message,paste:state.paste,pasteText:state.pasteText,exam:state.exam,newExam:state.newExam};refresh()}

  async function openFile(file){
    if(!file)return;
    if(!/\.pdf$/i.test(file.name)&&file.type!=='application/pdf')return fail('Escolha o arquivo PDF do edital.');
    if(file.size>MAX_FILE)return fail('Este PDF tem mais de 80 MB. Use uma versão menor ou cole o trecho com as matérias.');
    const current=++job;state={...blank(),step:'reading',fileName:file.name,exam:state.exam,newExam:state.newExam};refresh();
    try{
      const pdf=await readPdf(file,(page,total)=>{
        if(current!==job)return false;
        const bar=$('#editalProgress'),label=$('#editalProgressLabel');if(bar){bar.max=total;bar.value=page}if(label)label.textContent=`Lendo página ${page} de ${total}`;
      });
      if(!pdf||current!==job)return;
      const letters=pdf.lines.reduce((sum,line)=>sum+line.text.trim().length,0);
      if(letters/pdf.pages<60)return fail('Este PDF é uma imagem escaneada, sem texto para ler. Baixe a versão original no site da banca ou cole o trecho com as matérias.');
      showResult(window.studyosEditalParser.analyze(pdf.lines));
    }catch(error){
      if(current!==job)return;console.error(error);
      fail(error?.name==='PasswordException'?'Este PDF está protegido por senha. Baixe a versão sem senha no site da banca.':'Não consegui abrir este PDF. O arquivo pode estar incompleto; baixe de novo e tente outra vez.');
    }
  }

  const selected=()=>(state.review||[]).map(category=>({nome:category.name,materias:category.subjects.filter(subject=>subject.on&&subject.name.trim()).map(subject=>({nome:subject.name.trim(),assuntos:subject.topics}))})).filter(category=>category.materias.length);
  const payload=()=>({versao:'1.0',categorias:selected()});
  function totals(){const subjects=selected().flatMap(category=>category.materias);return{subjects:subjects.length,topics:subjects.reduce((sum,subject)=>sum+subject.assuntos.length,0)}}

  function startView(){
    return `<label class="edital-drop" id="editalDrop"><strong>Escolher o PDF do edital</strong><small>Ou arraste o arquivo para cá. A leitura acontece neste aparelho, sem internet.</small><input id="editalFile" type="file" accept="application/pdf,.pdf"></label>
      ${state.message?`<p class="edital-message" role="alert">${escapeHtml(state.message)}</p>`:''}
      <details class="edital-paste" ${state.paste?'open':''}><summary>Colar o texto em vez de enviar o PDF</summary><label for="editalText">Trecho do conteúdo programático</label><textarea id="editalText" rows="7" placeholder="LÍNGUA PORTUGUESA: 1 Compreensão de textos. 2 Ortografia…">${escapeHtml(state.pasteText)}</textarea><button type="button" class="secondary" id="editalReadText">Ler texto</button></details>`;
  }

  function readingView(){
    return `<div class="edital-reading"><strong>${escapeHtml(state.fileName)}</strong><progress id="editalProgress" aria-label="Leitura do PDF"></progress><div><small id="editalProgressLabel">Abrindo o arquivo</small><button type="button" class="secondary" id="editalCancel">Cancelar</button></div></div>`;
  }

  function subjectView(subject,categoryIndex,index){
    const key=`${categoryIndex}-${index}`;
    return `<details class="edital-subject ${subject.on?'':'off'}" data-edital-subject="${key}"><summary><input type="checkbox" data-edital-toggle="${key}" ${subject.on?'checked':''} aria-label="Importar ${escapeHtml(subject.name)}"><b>${escapeHtml(subject.name)}</b><small>${subject.topics.length?plural(subject.topics.length,'assunto','assuntos'):'sem assuntos'}</small></summary><div class="edital-subject-edit"><label for="editalName${key}">Nome da matéria</label><input id="editalName${key}" data-edital-name="${key}" maxlength="120" value="${escapeHtml(subject.name)}"><label for="editalTopics${key}">Assuntos, um por linha</label><textarea id="editalTopics${key}" data-edital-topics="${key}" rows="${Math.min(14,Math.max(4,subject.topics.length+1))}" spellcheck="false">${escapeHtml(subject.topics.join('\n'))}</textarea></div></details>`;
  }

  function summaryText(){const count=totals();return`${plural(count.subjects,'matéria','matérias')} e ${plural(count.topics,'assunto','assuntos')}`}

  function reviewView(){
    const {result}=state,exams=examTypes(),count=totals();
    const role=result.roles.length>1?`<div class="edital-field"><label for="editalRole">Cargo</label><select id="editalRole" data-smart-select="off"><option value="">Escolha o seu cargo (${result.roles.length} no edital)</option>${result.roles.map(item=>`<option value="${item.id}" ${item.id===state.roleId?'selected':''}>${item.number?`${item.number}. `:''}${escapeHtml(item.name)}</option>`).join('')}</select></div>`:'';
    const head=`<div class="edital-file"><div><strong>${escapeHtml(state.fileName||'Texto colado')}</strong><small>${result.roles.length>1&&!state.review?`${plural(result.roles.length,'cargo encontrado','cargos encontrados')}. Cada um tem matérias diferentes.`:'Confira o resultado antes de importar.'}</small></div><button type="button" class="secondary" id="editalRestart">Trocar edital</button></div>${result.found||!state.fileName?'':'<p class="edital-message">Não achei o título “Conteúdo programático” neste PDF, então procurei no documento inteiro. Confira a lista com mais atenção.</p>'}${role}`;
    if(!state.review)return head;
    if(!state.review.length)return `${head}<p class="edital-message">Não encontrei matérias para este cargo. Escolha outro ou cole o trecho do edital.</p>`;
    return `${head}<label class="edital-check"><input type="checkbox" id="editalDetailed" ${state.detailed?'checked':''}><span>Incluir subtópicos <small>Desmarque para uma lista mais curta. As edições abaixo são refeitas.</small></span></label>
      <div class="edital-review">${state.review.map((category,categoryIndex)=>`<section><h4>${escapeHtml(category.name)}</h4>${category.subjects.map((subject,index)=>subjectView(subject,categoryIndex,index)).join('')}</section>`).join('')}</div>
      <div class="edital-finish"><div class="edital-field"><label for="editalExam">Importar para a prova</label><select id="editalExam" data-smart-select="off"><option value="${NEW_EXAM}" ${state.exam===NEW_EXAM?'selected':''}>Criar uma prova nova</option>${exams.map(name=>`<option value="${escapeHtml(name)}" ${name===state.exam?'selected':''}>${escapeHtml(name)}</option>`).join('')}</select></div><div class="edital-field" id="editalNewExamField" ${state.exam===NEW_EXAM?'':'hidden'}><label for="editalNewExam">Nome da prova nova</label><input id="editalNewExam" maxlength="120" placeholder="Ex.: TRT 15 2026" value="${escapeHtml(state.newExam)}"></div></div>
      <p class="edital-message" id="editalFinishMessage" role="alert" hidden></p>
      <div class="edital-actions"><span id="editalTotals">${summaryText()}</span><button type="button" class="secondary" id="editalDownload" ${count.subjects?'':'disabled'}>Baixar JSON</button><button type="button" class="primary" id="editalImport" ${count.subjects?'':'disabled'}>Importar matérias</button></div>`;
  }

  function card(){
    const body=state.step==='reading'?readingView():state.step==='review'?reviewView():startView();
    return `<section class="taxonomy-import-card edital-card" id="editalCard"><h3>Importar do edital</h3><p>O StudyOS encontra as matérias e os assuntos no PDF do edital. Você revisa a lista antes de salvar.</p>${body}</section>`;
  }

  settings=function(){return baseEditalSettings().replace('<details class="taxonomy-json">',()=>`${card()}<details class="taxonomy-json">`)};

  function refresh(){const current=$('#editalCard');if(!current)return;current.outerHTML=card();bindCard()}
  function updateTotals(){const label=$('#editalTotals'),button=$('#editalImport');if(label)label.textContent=summaryText();if(button)button.disabled=!totals().subjects;const file=$('#editalDownload');if(file)file.disabled=!totals().subjects}
  function subjectFor(key){const [category,index]=key.split('-').map(Number);return state.review[category].subjects[index]}

  async function importReview(){
    const message=$('#editalFinishMessage'),warn=text=>{if(message){message.hidden=false;message.textContent=text}};
    let exam=state.exam;
    if(exam===NEW_EXAM){
      const name=state.newExam.replace(/\s+/g,' ').trim();if(!name){warn('Dê um nome para a prova nova.');$('#editalNewExam')?.focus();return}
      exam=examTypes().find(item=>item.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR'))||name;
    }
    const button=$('#editalImport'),before=state;if(button)button.disabled=true;
    try{
      const draft=window.studyosTaxonomyImport.parse(payload());state=blank();
      if(!await window.studyosTaxonomyImport.apply(draft,exam)){state=before;if(button)button.disabled=false}
    }catch(error){state=before;refresh();const alertBox=$('#editalFinishMessage');if(alertBox){alertBox.hidden=false;alertBox.textContent=error.message||'Não foi possível importar.'}}
  }

  function download(){
    const link=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(payload(),null,2)],{type:'application/json'}));
    link.href=url;link.download=`${(state.fileName||'edital').replace(/\.pdf$/i,'')}-materias.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  function bindCard(){
    const root=$('#editalCard');if(!root)return;
    const on=(id,type,handler)=>$(id)?.addEventListener(type,handler);
    on('#editalFile','change',event=>openFile(event.target.files?.[0]));
    const drop=$('#editalDrop');
    if(drop){
      ['dragenter','dragover'].forEach(type=>drop.addEventListener(type,event=>{event.preventDefault();drop.classList.add('dragging')}));
      ['dragleave','drop'].forEach(type=>drop.addEventListener(type,event=>{event.preventDefault();drop.classList.remove('dragging')}));
      drop.addEventListener('drop',event=>openFile(event.dataTransfer?.files?.[0]));
    }
    $('.edital-paste',root)?.addEventListener('toggle',event=>{state.paste=event.target.open});
    on('#editalText','input',event=>{state.pasteText=event.target.value});
    on('#editalReadText','click',()=>{if(!state.pasteText.trim())return fail('Cole o trecho do edital antes de ler.');showResult(window.studyosEditalParser.analyze(state.pasteText))});
    on('#editalCancel','click',()=>{job++;state=blank();refresh()});
    on('#editalRestart','click',()=>{state=blank();refresh()});
    on('#editalRole','change',event=>{state.roleId=event.target.value;if(state.roleId)buildReview();else state.review=null;refresh()});
    on('#editalDetailed','change',event=>{state.detailed=event.target.checked;buildReview();refresh()});
    on('#editalExam','change',event=>{state.exam=event.target.value;const field=$('#editalNewExamField');if(field)field.hidden=state.exam!==NEW_EXAM});
    on('#editalNewExam','input',event=>{state.newExam=event.target.value});
    on('#editalDownload','click',download);on('#editalImport','click',importReview);
    root.addEventListener('change',event=>{const key=event.target.dataset?.editalToggle;if(!key)return;subjectFor(key).on=event.target.checked;event.target.closest('.edital-subject').classList.toggle('off',!event.target.checked);updateTotals()});
    root.addEventListener('input',event=>{
      const {editalName,editalTopics}=event.target.dataset||{},key=editalName||editalTopics;if(!key)return;
      const subject=subjectFor(key),row=event.target.closest('.edital-subject');
      if(editalName){subject.name=event.target.value;row.querySelector('b').textContent=event.target.value||'Sem nome'}
      else{subject.topics=event.target.value.split('\n').map(line=>line.trim().slice(0,180)).filter(Boolean);row.querySelector('summary small').textContent=subject.topics.length?plural(subject.topics.length,'assunto','assuntos'):'sem assuntos'}
      updateTotals();
    });
  }

  bind=function(){baseEditalBind();if(page==='settings'&&settingsTab==='taxonomy')bindCard()};
  window.studyosEditalImport={openFile,state:()=>state};
})();
