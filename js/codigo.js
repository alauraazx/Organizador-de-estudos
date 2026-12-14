function ler(chave, padrao) {
  const valor = localStorage.getItem(chave);
  return valor === null ? padrao : JSON.parse(valor);
}

function salvar(chave, valor) {
  localStorage.setItem(chave, JSON.stringify(valor));
}

function pegar(id) {
  return document.getElementById(id);
}

function criar(tag, texto) {
  const elemento = document.createElement(tag);
  elemento.textContent = texto;
  return elemento;
}

// ===== Modo escuro (fica salvo ao trocar de página) =====
const botaoTema = pegar("botao-tema");

function aplicarTema() {
  const escuro = ler("escuro", false);
  document.body.classList.toggle("escuro", escuro);
  botaoTema.textContent = escuro ? "Modo claro" : "Modo escuro";
}

botaoTema.addEventListener("click", function () {
  salvar("escuro", !ler("escuro", false));
  aplicarTema();
});

aplicarTema();

// ===== Página inicial =====
function paginaInicio() {
  const hora = new Date().getHours();
  pegar("saudacao").textContent =
    hora < 12 ? "Bom dia!" : hora < 18 ? "Boa tarde!" : "Boa noite!";

  const tarefas = ler("tarefas", []);
  const notas = ler("notas", []);
  pegar("resumo-pendentes").textContent = tarefas.filter(t => !t.feita).length;
  pegar("resumo-ciclos").textContent = ler("ciclos", 0);

  if (notas.length > 0) {
    const soma = notas.reduce((total, n) => total + n.media, 0);
    pegar("resumo-media").textContent = (soma / notas.length).toFixed(1);
  }

  const recorde = ler("recorde", null);
  if (recorde !== null) {
    pegar("resumo-quiz").textContent = recorde;
  }
}

// ===== Tarefas =====
function paginaTarefas() {
  let tarefas = ler("tarefas", []);
  let filtro = "todas";

  function mostrar() {
    const lista = pegar("lista-tarefas");
    lista.textContent = "";

    const visiveis = tarefas.filter(function (t) {
      if (filtro === "pendentes") return !t.feita;
      if (filtro === "concluidas") return t.feita;
      return true;
    });

    visiveis.forEach(function (tarefa) {
      const item = criar("li", "");
      item.className = tarefa.prioridade + (tarefa.feita ? " concluida" : "");

      let texto = tarefa.titulo;
      if (tarefa.prazo) {
        texto += " (até " + tarefa.prazo.split("-").reverse().join("/") + ")";
      }

      const nome = criar("span", texto);
      nome.addEventListener("click", function () {
        tarefa.feita = !tarefa.feita;
        atualizar();
      });

      const excluir = criar("button", "Excluir");
      excluir.addEventListener("click", function () {
        tarefas = tarefas.filter(t => t !== tarefa);
        atualizar();
      });

      item.append(nome, excluir);
      lista.appendChild(item);
    });

    pegar("vazio").hidden = visiveis.length > 0;
  }

  function atualizar() {
    salvar("tarefas", tarefas);
    mostrar();
  }

  pegar("form-tarefa").addEventListener("submit", function (evento) {
    evento.preventDefault();
    const titulo = pegar("titulo").value.trim();
    if (titulo === "") return;

    tarefas.push({
      titulo: titulo,
      prazo: pegar("prazo").value,
      prioridade: pegar("prioridade").value,
      feita: false
    });
    this.reset();
    atualizar();
  });

  document.querySelectorAll("[data-filtro]").forEach(function (botao) {
    botao.addEventListener("click", function () {
      filtro = botao.dataset.filtro;
      document.querySelector(".filtros .ativo").classList.remove("ativo");
      botao.classList.add("ativo");
      mostrar();
    });
  });

  mostrar();
}

// ===== Cronômetro =====
function paginaCronometro() {
  let emFoco = true;
  let total = 25 * 60;
  let restante = total;
  let intervalo = null;
  let fim = 0;

  function mostrar() {
    const min = String(Math.floor(restante / 60)).padStart(2, "0");
    const seg = String(restante % 60).padStart(2, "0");
    pegar("tempo").textContent = min + ":" + seg;
    pegar("modo").textContent = emFoco ? "Foco" : "Pausa";
    pegar("barra").value = ((total - restante) / total) * 100;
    pegar("ciclos").textContent = ler("ciclos", 0);
  }

  function parar() {
    clearInterval(intervalo);
    intervalo = null;
    pegar("iniciar").textContent = "Iniciar";
  }

  function zerar() {
    parar();
    const campo = pegar(emFoco ? "min-foco" : "min-pausa");
    const minutos = Math.max(1, Math.round(Number(campo.value)) || 1);
    total = minutos * 60;
    restante = total;
    mostrar();
  }

  function contar() {
    // usa o relógio para não atrasar quando a aba fica em segundo plano
    restante = Math.max(0, Math.round((fim - Date.now()) / 1000));
    mostrar();

    if (restante === 0) {
      if (emFoco) salvar("ciclos", ler("ciclos", 0) + 1);
      alert(emFoco ? "Foco concluído! Faça uma pausa." : "Pausa encerrada!");
      emFoco = !emFoco;
      zerar();
    }
  }

  pegar("iniciar").addEventListener("click", function () {
    if (intervalo) {
      parar();
    } else {
      fim = Date.now() + restante * 1000;
      intervalo = setInterval(contar, 250);
      this.textContent = "Pausar";
    }
  });

  pegar("zerar").addEventListener("click", zerar);
  pegar("trocar").addEventListener("click", function () {
    emFoco = !emFoco;
    zerar();
  });
  pegar("min-foco").addEventListener("change", zerar);
  pegar("min-pausa").addEventListener("change", zerar);

  mostrar();
}

// ===== Notas =====
function paginaNotas() {
  let notas = ler("notas", []);

  function mostrar() {
    const tabela = pegar("tabela-notas");
    tabela.textContent = "";

    notas.forEach(function (nota, indice) {
      const linha = criar("tr", "");
      const situacao = criar("td", nota.media >= 6 ? "Aprovado" : "Reprovado");
      situacao.className = nota.media >= 6 ? "aprovado" : "reprovado";

      const botao = criar("button", "X");
      botao.addEventListener("click", function () {
        notas.splice(indice, 1);
        salvar("notas", notas);
        mostrar();
      });
      const celula = criar("td", "");
      celula.appendChild(botao);

      linha.append(criar("td", nota.materia), criar("td", nota.media.toFixed(1)), situacao, celula);
      tabela.appendChild(linha);
    });
  }

  pegar("form-nota").addEventListener("submit", function (evento) {
    evento.preventDefault();
    const media = (Number(pegar("n1").value) + Number(pegar("n2").value)) / 2;
    notas.push({ materia: pegar("materia").value.trim(), media: Math.round(media * 10) / 10 });
    salvar("notas", notas);
    this.reset();
    mostrar();
  });

  mostrar();
}

// ===== Quiz =====
function paginaQuiz() {
  const perguntas = [
    { texto: "O que significa HTML?", opcoes: ["HyperText Markup Language", "High Tech Modern Language", "Home Tool Markup Language"], certa: 0 },
    { texto: "Qual linguagem define o estilo da página?", opcoes: ["HTML", "CSS", "SQL"], certa: 1 },
    { texto: "Qual tag cria um link?", opcoes: ["<link>", "<href>", "<a>"], certa: 2 },
    { texto: "Como declarar uma constante em JavaScript?", opcoes: ["const", "fixo", "static"], certa: 0 },
    { texto: "Qual propriedade CSS muda a cor do texto?", opcoes: ["font-color", "color", "text-style"], certa: 1 }
  ];
  let atual = 0;
  let pontos = 0;

  function mostrar() {
    const p = perguntas[atual];
    pegar("pergunta").textContent = p.texto;
    pegar("progresso-quiz").textContent = "Pergunta " + (atual + 1) + " de " + perguntas.length;
    pegar("retorno").textContent = "";
    pegar("proxima").hidden = true;
    pegar("proxima").textContent = "Próxima";
    pegar("opcoes").textContent = "";

    p.opcoes.forEach(function (opcao, indice) {
      const botao = criar("button", opcao);
      botao.addEventListener("click", function () {
        responder(indice);
      });
      pegar("opcoes").appendChild(botao);
    });
  }

  function responder(indice) {
    const certa = perguntas[atual].certa;
    const botoes = pegar("opcoes").children;
    for (const b of botoes) b.disabled = true;
    botoes[certa].classList.add("certa");

    if (indice === certa) {
      pontos++;
      pegar("retorno").textContent = "Acertou!";
    } else {
      botoes[indice].classList.add("errada");
      pegar("retorno").textContent = "Errou.";
    }
    pegar("proxima").hidden = false;
  }

  pegar("proxima").addEventListener("click", function () {
    if (atual === perguntas.length) {
      atual = 0;
      pontos = 0;
      mostrar();
      return;
    }

    atual++;
    if (atual < perguntas.length) {
      mostrar();
    } else {
      salvar("recorde", Math.max(pontos, ler("recorde", 0)));
      pegar("pergunta").textContent = "Fim do quiz!";
      pegar("progresso-quiz").textContent = "Você acertou " + pontos + " de " + perguntas.length + ".";
      pegar("opcoes").textContent = "";
      pegar("retorno").textContent = "";
      this.textContent = "Jogar de novo";
    }
  });

  mostrar();
}

// ===== Contato (simulação) =====
function paginaContato() {
  pegar("form-contato").addEventListener("submit", function (evento) {
    evento.preventDefault();
    const nome = pegar("nome").value.trim();
    const email = pegar("email").value.trim();
    const mensagem = pegar("mensagem").value.trim();
    const resposta = pegar("resposta");

    if (!nome || !mensagem || !email.includes("@")) {
      resposta.className = "reprovado";
      resposta.textContent = "Preencha todos os campos com um e-mail válido.";
      return;
    }

    resposta.className = "aprovado";
    resposta.textContent = "Obrigado, " + nome + "! Mensagem registrada (simulação).";
    this.reset();
  });
}

// ===== Troca de páginas =====
const paginas = ["inicio", "tarefas", "cronometro", "notas", "quiz", "contato"];

function trocarPagina() {
  let atual = location.hash.replace("#", "");
  if (!paginas.includes(atual)) atual = "inicio";

  paginas.forEach(function (p) {
    pegar("pg-" + p).hidden = p !== atual;
  });
  document.querySelectorAll("nav a").forEach(function (link) {
    link.classList.toggle("atual", link.hash === "#" + atual);
  });
  if (atual === "inicio") paginaInicio();
  window.scrollTo(0, 0);
}

paginaTarefas();
paginaCronometro();
paginaNotas();
paginaQuiz();
paginaContato();
window.addEventListener("hashchange", trocarPagina);
trocarPagina();