var cartella1 = generaCartella();

$(document).ready(function(){
    $(".tabellone").html(cartella1);
    $(".tabellone2").html(generaCartella());

    /*$("table").on("click",".casella",function(){
        var id = $(this).attr("id");
        $(".cas-" + id).toggleClass("casellaCoperta");
    });*/
    $(".casella").click(function(){
        if($(this).hasClass("casellaVincitore")) return;		/* i numeri vincenti non si toccano */
        var id = $(this).attr("id");
        $(".cas-" + id).toggleClass("casellaCoperta");
    });
});

function generaCartella(){
    var arrayNum = popolaArray();
    var s = '<table class="table table-borderless" id="tabella">'
    
    for(i=0;i<3;i++){
        s += '<tr>';
        var nBianchi = 0;
        var nNumeri = 0;

        for(j=0;j<9;j++){
            if(nBianchi < 4 && inseriscoSpazio()){
                s += '<td class="casella">&nbsp;</td>';
                nBianchi++;
            }else{
                if(nNumeri < 5){
                    var rndPos = Math.floor(Math.random() * arrayNum.length + 1);
                    var num = arrayNum.splice((rndPos - 1), 1);
                    s += '<td class="casella cas-' + num + '" id="' + num + '">' + num + '</td>';
                    nNumeri++;
                }else{
                    s += '<td class="casella">&nbsp;</td>';
                }
            }
        }

        s += '</tr>';
    }

    s += '</table>';
    return s;
}

function inseriscoSpazio(){
    return Math.floor(Math.random() * 2);
}

function popolaArray(){
    var a = new Array();
    
    for(i=0;i<90;i++){
        a[i] = i + 1;
    }

    return a;
}

function aggiungiCartella(){
    $(".tabellone2").slideToggle("slow");
}

/* gestione username del giocatore */
var socketCartella = null;
var giocate = new Array("ambo", "terna", "quaterna", "cinquina", "decina", "tombola", "tombolino");
var giocatePunti = new Array(2, 3, 4, 5, 10, 15, 15);		/* quanti numeri servono per ogni giocate */

$(document).ready(function(){
    var nome = localStorage.getItem('tombolaUsername');

    if(nome){
        mostraNome(nome);
        registraGiocatore(nome);
    }else{
        $("#modale-username").css("display","block");
        $("#inputUsername").focus();
    }

    $("#inputUsername").keydown(function(e){
        if(e.which === 13){		// premuto invio
            confermaUsername();
        }
    });

    // se la pagina viene aperta dopo la proclamazione, marco subito i numeri vincenti
    $.ajax({
        url: 'leggiNumeri',
        contentType: 'application/json',
        success: function(response){
            applicaVincito(response);
        }
    });
});

function socketGiocatore(){
    if(socketCartella === null){
        socketCartella = io({ transports: ['websocket'] });

        // se il websocket viene bloccato riprovo con il trasporto di default
        socketCartella.on('connect_error', function(){
            if(socketCartella.io.opts.transports.length === 1){
                socketCartella.io.opts.transports = ['polling', 'websocket'];
                if(socketCartella.io.engine) socketCartella.io.engine.close();
                socketCartella.connect();
            }
        });

        // quando viene proclamato un vincitore marco i numeri sulla mia cartella
        socketCartella.on('vincitore dichiarato', function(response){
            applicaVincito(response);
        });

        // con una nuova partita tolgo i numeri vincenti precedenti
        socketCartella.on('partita ricominciata', function(){
            $(".casellaVincitore").removeClass("casellaVincitore");
        });
    }
    return socketCartella;
}

function mostraNome(nome){
    $("#nomeGiocatore").html(nome);
}

/* comunico al server la username del giocatore */
function registraGiocatore(nome){
    socketGiocatore().emit('registra giocatore', nome);
}

function confermaUsername(){
    var nome = $("#inputUsername").val().replace(/^\s+|\s+$/g, '');

    if(nome.length === 0){
        $("#inputUsername").attr("placeholder", "Inserisci un nome!");
        return;
    }

    localStorage.setItem('tombolaUsername', nome);
    $("#modale-username").css("display","none");
    mostraNome(nome);
    registraGiocatore(nome);
}

function cambiaNome(){
    $("#inputUsername").val(localStorage.getItem('tombolaUsername') || '');
    $("#modale-username").css("display","block");
    $("#inputUsername").focus();
}

/* se il vincitore proclamato sono io, marco i numeri vincenti sulla cartella */
function applicaVincito(partita){
    if(!partita || !partita.vincitori || partita.vincitori.length === 0) return;

    var v = partita.vincitori[0];
    var mioNome = localStorage.getItem('tombolaUsername') || '';
    if(mioNome.length === 0 || v.nome !== mioNome) return;		// il vincitore non sono io

    var idx = giocate.indexOf(v.giocata);
    var nQuanti = (idx >= 0) ? giocatePunti[idx] : 2;

    var numeri = v.numeri;
    if(!numeri || numeri.length === 0){
        // i numeri non sono ancora salvati: li ricavo e li comunico al server
        numeri = calcolaNumeriVincita(partita, nQuanti);
        if(numeri.length > 0){
            socketGiocatore().emit('numeri vincitori', { numeri: numeri });
        }
    }

    marcaNumeri(numeri);
}

/* numeri della cartella già estratti, dal più recente al meno recente */
function calcolaNumeriVincita(partita, nQuanti){
    var estratti = partita.numeriEstratti || [];
    var numeri = new Array();

    for(var i = 0; i < estratti.length && numeri.length < nQuanti; i++){
        var n = parseInt(estratti[i], 10);
        if($(".cas-" + n).length > 0){		// il numero è presente sulla mia cartella
            numeri.push(n);
        }
    }

    return numeri;
}

/* coloro i numeri vincenti e li rendo non toccabili */
function marcaNumeri(numeri){
    numeri.forEach(function(n){
        $(".cas-" + n).addClass("casellaVincitore").removeClass("casellaCoperta");
    });
}