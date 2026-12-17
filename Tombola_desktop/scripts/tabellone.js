var numeriEstratti = new Array();       // contiene i numeri che sono stati estratti
var giocataCorrente = 0;                // indica la giocata in corso (pos. nell'array giocate)
var giocate = new Array("ambo", "terna", "quaterna", "cinquina", "decina", "tombola", "tombolino");

$(document).ready(function(){
    creazioneTabella();                                 /* creazione della tabella */
    ripristinoDatiPrec();                               /* ripristino numeri da json */
    controlloNumeri();                                  // controllo disponibilità di nuovi numeri
});

/* funzione per creare la tabella */
function creazioneTabella() {
	var n = 1;
	var tab = '<table class="table table-borderless" id="tabella">';

	for (i = 1; i <= 9; i++) {
		tab += '<tr>';
		for (j = 1; j <= 10; j++) {
			tab += '<td class="casella" id="' + n + '">' + n + '</td>';
			n++;
		}
		tab += '</tr>';
	}

	$(".tabellone").append(tab);
}

/* funzione per differenza di due array */
Array.prototype.diff = function(a) {
    return this.filter(function(i) {return a.indexOf(i) < 0;});
};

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
	}

	return socketCondiviso;
}

function controlloNumeri(){
    // apro un socket e controllo se è arrivato un nuovo numero o se la partita è ricominciata
    var socket = getSocket();
    if(!socket) return;

    // quando un giocatore si registra aggiorno l'elenco
    socket.on('elenco aggiornato', function(response){
        mostraGiocatori(response);
    });

    // quando l'estrattore dichiara un vincitore lo mostro nel riquadro grande
    socket.on('vincitore dichiarato', function(response){
        mostraVincitore(response);
    });

    socket.on('nuovo numero estratto', function(response){
        /* controllo se ci sono differenze tra i numeri */
        var tmp = response.numeriEstratti.diff(numeriEstratti);    /* la differenza dei due array viene messa qui */
        if(tmp.length > 0){ /* se vi sono effettivamente delle differenze */
            /* prendo sempre il numero in prima posizione */
            $("#" + tmp[0]).css({ "background-color": "#ff3300", "border": "1.5px solid brown", "color": "white" });
            
            numeriEstratti = response.numeriEstratti;
            giocataCorrente = response.giocataCorrente; /* recupero la giocata in corso */
            mostraNumero(tmp[0]);
        }
    });
    socket.on('partita ricominciata', function(){
        location.reload();
    });
}

function mostraNumero(num){
    $("#numeroEstratto").html(num);           
    $("strong").html(giocate[giocataCorrente]);

    //nascondo la tabella e mostro il numero estratto
	$("#tabella").css("display", "none");
	$(".bigNumber").css("display", "block");

	setTimeout(
		function () {
			$("#tabella").css("display", "table");
			$(".bigNumber").css("display", "none");
		}, 750);
}

function ripristinoDatiPrec(){
    $.ajax({
		url: 'leggiNumeri',
		contentType: 'application/json',
		success: function(response){
            numeriEstratti = response.numeriEstratti;   /* recupero i numeri estratti */
            giocataCorrente = response.giocataCorrente; /* recupero la giocata in corso */

            numeriEstratti.forEach(function(i){
				$("#" + i).css({ "background-color": "#ff3300", "border": "1.5px solid brown", "color": "white" });
            });
            
            $("strong").html(giocate[giocataCorrente]);

            // mostro giocatori registrati e ultimo vincitore
            mostraGiocatori(response);
            mostraVincitore(response, true);
        }
	});
}

/* mostro l'elenco dei giocatori registrati */
function mostraGiocatori(partita){
    if(partita.giocatori && partita.giocatori.length > 0){
        $("#par-giocatori").html("Giocatori in partita: <strong>" + partita.giocatori.join(", ") + "</strong>");
    }
}

/* mostro il vincitore del round nel riquadro grande */
function mostraVincitore(partita, soloRiga){
    if(!partita.vincitori || partita.vincitori.length === 0){
        $("#par-vincitore").html("");
        return;
    }

    var v = partita.vincitori[0];
    $("#par-vincitore").html("Ultimo vincitore: <strong>" + v.giocata + "</strong> - " + v.nome);

    if(soloRiga){		// al caricamento della pagina mostro solo la riga, senza coprire il tabellone
        return;
    }

    $("#roundVincitore").html(v.giocata);
    $("#nomeVincitore").html(v.nome);

    //nascondo la tabella e mostro il vincitore
    $("#tabella").css("display", "none");
    $(".bigNumber").css("display", "none");
    $("#boxVincitore").css("display", "block");

    setTimeout(
        function () {
            $("#tabella").css("display", "table");
            $("#boxVincitore").css("display", "none");
        }, 4000);
}