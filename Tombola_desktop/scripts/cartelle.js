var cartella1 = generaCartella();

$(document).ready(function(){
    $(".tabellone").html(cartella1);
    $(".tabellone2").html(generaCartella());

    /*$("table").on("click",".casella",function(){
        var id = $(this).attr("id");
        $(".cas-" + id).toggleClass("casellaCoperta");
    });*/
    $(".casella").click(function(){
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