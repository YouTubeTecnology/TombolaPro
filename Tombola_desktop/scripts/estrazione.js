var numeriDisponibili = new Array;			/* contiene i numeri non ancora estratti */
var giocate = new Array("ambo", "terna", "quaterna", "cinquina", "decina", "tombola", "tombolino");
var giocataCorrente = 0;					/* indica la giocata in corso (pos. array giocate) */
var numeriEstratti = new Array;				// contiene i numeri che sono stati estratti
var partitaInCorso = null;					/* stato della partita: null finché non viene letto dal server */

/* aggiorno l'interfaccia in base allo stato della partita */
function aggiornaStatoPartita(p){	partitaInCorso = (p === true) || !!(p && p.inCorso === true);

	if(partitaInCorso){
		$("#statoPartita").html("<strong style='color:#2e7d32;'>In corso</strong>");
		$("#btnAvviaPartita").hide();
		$("#btnTerminaPartita").show();
	}else{
		$("#statoPartita").html("<strong style='color:#c00;'>Non iniziata</strong>");
		$("#btnAvviaPartita").show();
		$("#btnTerminaPartita").hide();
	}
}

/* l'estrattore avvia la partita: da questo momento le cartelle dei giocatori si sbloccano */
function avviaPartita(){
	var socket = getSocket();
	if(socket) socket.emit('inizia partita');
}

/* l'estrattore termina la partita: le cartelle dei giocatori vengono bloccate */
function terminaPartita(){
	var socket = getSocket();
	if(socket) socket.emit('termina partita');
}

// mi collego subito al server per ricevere lo stato della partita
$(document).ready(function(){
	getSocket();
});

/* caricamento numeri precedenti */
function caricaDatiPrec(){
	$.ajax({
		url: 'leggiNumeri',
		contentType: 'application/json',
		success: function(response){
			// quando viene caricato l'array vengono ripristinati i vecchi numeri
			numeriEstratti = response.numeriEstratti;

			numeriDisponibili = numeriDisponibili.diff(numeriEstratti);		// differenza tra i numeri disponibili e quelli che sono stati estratti
			$(".lastNumbers").html(numeriEstratti.toString());
			
			numeriEstratti.forEach(function(i){		// evidenzio i numeri che erano stati estratti
				$("#" + i).css({ "background-color": "#ff3300", "border": "1.5px solid brown", "color": "white" });
			});

			//recupero giocata
			giocataCorrente = response.giocataCorrente;
			document.getElementById("giocataValida").innerHTML = giocate[giocataCorrente];

			//recupero elenco giocatori registrati
			aggiornaElencoGiocatori(response.giocatori);

			//recupero lo stato della partita (iniziata o no)
			aggiornaStatoPartita(response);
		}
	});
};

/* aggiorno il menu a tendina con i giocatori registrati */
function aggiornaElencoGiocatori(giocatori){
	var s = '<option value="">-- scegli il giocatore --</option>';

	(giocatori || []).forEach(function(g){
		s += '<option value="' + g + '">' + g + '</option>';
	});

	$("#selectVincitore").html(s);
}

/* l'estrattore dichiara chi ha vinto il round corrente */
function dichiaraVincitore(){
	if(partitaInCorso === false){
		msgbox("Partita non iniziata", "Premi <b>Inizia partita</b> prima di dichiarare un vincitore.");
		return;
	}

	var nome = $("#selectVincitore").val();

	if(!nome){
		msgbox("Errore", "Seleziona prima il giocatore vincitore.");
		return;
	}

	var socket = getSocket();
	if(socket) socket.emit('nuovo vincitore', { nome: nome, giocata: giocate[giocataCorrente] });
	msgbox("Vincitore dichiarato", "<b>" + nome + "</b> - " + giocate[giocataCorrente]);
}


function creazioneTabella() {
	var n = 1;
	document.write('<table class="table table-borderless" id="tabella">');

	for (i = 1; i <= 9; i++) {
		document.write('<tr>');
		for (j = 1; j <= 10; j++) {
			document.write('<td class="casella" id="' + n + '">' + n + '</td>');
			n++;
		}
		document.write('</tr>');
	}

	document.write('</table>');
}

function popolaArrayNumeri() {
	for (i = 0; i < 90; i++) {
		numeriDisponibili.push(i + 1);
	}
}

function estrazione(num) {
	if(partitaInCorso === false){		/* la partita non è ancora stata avviata */
		msgbox("Partita non iniziata", "Premi <b>Inizia partita</b> per poter estrarre i numeri.");
		return;
	}

	if(num == null){
		var rnd = Math.floor((Math.random() * numeriDisponibili.length + 1));
		num = numeriDisponibili.splice((rnd - 1), 1);	/* viene rimosso l'elemento rnd e non vengono lasciati spazi */
	}else{
		num = Array(num);
	}

	$("#" + num).css({ "background-color": "#ff3300", "border": "1.5px solid brown", "color": "white" });	// evidenzio il numero estratto
	
	$("#numeroEstratto").html(num);
	numeriEstratti.unshift(num);

	//nascondo la tabella e mostro il numero estratto
	$("#tabella").css("display", "none");
	$(".bigNumber").css("display", "block");

	setTimeout(
		function () {
			$("#tabella").css("display", "table");
			$(".bigNumber").css("display", "none");
		}, 1000);

	$(".lastNumbers").html(numeriEstratti.toString());
console.log(num);
	scritturaSuFile(num);
}

function avanzaGiocata() {
	if (giocataCorrente >= 6) {
		msgbox("Errore", "Le giocate sono esaurite.");
	} else {
		giocataCorrente++;
		document.getElementById("giocataValida").innerHTML = giocate[giocataCorrente];
	}
}

function arretraGiocata() {
	if (giocataCorrente <= 0) {
		msgbox("Errore", "Impossibile andare indietro.");
	} else {
		giocataCorrente--;
		document.getElementById("giocataValida").innerHTML = giocate[giocataCorrente];
	}
}

function nuovaPartita() {
	var btnSi = "<button class='btn btn-brown' onclick='cancellaTutto()'>&nbsp;Si&nbsp;</button>";
	var btnNo = "<button class='btn btn-brown' onclick='closeModal()'>&nbsp;No&nbsp;</button>";
	msgbox("Avviso", "Vuoi iniziare una nuova partita?<br>" + btnSi + "&nbsp;" + btnNo);
}

function tornaIndietro() {
	var btnSi = "<button class='btn btn-brown' onclick='goToHome()'>&nbsp;Si&nbsp;</button>";
	var btnNo = "<button class='btn btn-brown' onclick='closeModal()'>&nbsp;No&nbsp;</button>";
	msgbox("Avviso", "Vuoi tornare alla home page?<br>" + btnSi + "&nbsp;" + btnNo);
}

/* socket condiviso: una sola connessione per la pagina, trasporto websocket (più veloce) */
var socketCondiviso = null;

function getSocket(){
	if(typeof io === 'undefined') return null;

	if(socketCondiviso === null){
		socketCondiviso = io({ transports: ['websocket'] });

		// se il websocket viene bloccato riprovo con il trasporto di default
		socketCondiviso.on('connect_error', function(){
			if(socketCondiviso.io.opts.transports.length === 1){
				socketCondiviso.io.opts.transports = ['polling', 'websocket'];
				if(socketCondiviso.io.engine) socketCondiviso.io.engine.close();
				socketCondiviso.connect();
			}
		});

		// lo stato della partita (iniziata/terminata) arriva dall'estrattore
		socketCondiviso.on('stato partita', function(response){
			aggiornaStatoPartita(response);
		});
	}

	return socketCondiviso;
}

/* funzione per differenza di due array */
Array.prototype.diff = function(a) {
    return this.filter(function(i) {return a.indexOf(i) < 0;});
};

/* funzione per il salvataggio su json della partita */
function scritturaSuFile(num){
	// uso il socket condiviso per comunicare al server che ho estratto un nuovo numero
	var socket = getSocket();
	if(socket) socket.emit('nuovo numero', {numero: num, giocataCorrente: giocataCorrente});
	return false;
}

/* funzione per cancellare il tabellone e iniziare una nuova partita */
function cancellaTutto(){
	// comunico al server che bisogna ricominciare una nuova partita
	var socket = getSocket();
	if(!socket) return;
	socket.emit('nuova partita');
	
	// quando i dati vecchi sono stati cancellati si riaggiorna la vista
	socket.on('partita ricominciata',function(){
		location.reload();
	});
}

function inserisciNumero(){
	estrazione($("#numeroDaInserire").val());
}