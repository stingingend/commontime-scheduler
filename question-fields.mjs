// Shared by the participant form and the host's draft preview.
export function questionField(question,index){
 const choice=['radio','checkbox'].includes(question.type),wrap=document.createElement(choice?'fieldset':'div');wrap.className='question-field';
 const label=document.createElement(choice?'legend':'label');label.textContent=question.title;if(!choice)label.htmlFor='question-'+index;
 if(question.required){const star=document.createElement('span');star.className='question-required';star.textContent=' *';label.append(star);}wrap.append(label);
 const help=document.createElement('p');help.className='question-help';help.id='help-'+index;help.textContent=question.help||'';wrap.append(help);
 if(choice){question.options.forEach(option=>{const row=document.createElement('label');row.className='question-option';const input=document.createElement('input');input.type=question.type;input.name=question.name;input.value=option;input.required=question.required&&question.type==='radio';input.setAttribute('aria-describedby',help.id);row.append(input,document.createTextNode(option));wrap.append(row);});if(question.required&&question.type==='checkbox'){const inputs=[...wrap.querySelectorAll('input')];const validate=()=>inputs[0].setCustomValidity(inputs.some(i=>i.checked)?'':'Choose at least one answer.');wrap.addEventListener('change',validate);validate();}}
 else{const input=document.createElement(question.type==='paragraph'?'textarea':question.type==='select'?'select':'input');input.id=label.htmlFor;input.name=question.name;input.required=question.required;input.setAttribute('aria-describedby',help.id);if(question.type==='select'){input.append(new Option('Choose an answer',''));question.options.forEach(option=>input.append(new Option(option,option)));}else if(question.type!=='paragraph')input.type=question.type==='email'?'email':'text';wrap.append(input);}
 return wrap;
}
