// components/ReciboPago.tsx
'use client'

interface DatosRecibo {
  folio: string;
  fecha: string;
  cliente: { nombre: string; telefono: string | null };
  costoTotal: number;
  saldoAnterior: number;
  montoAbonado: number;
  nuevoSaldo: number;
  metodoPago: string;
}

export default function ReciboPago({ datos, onClose }: { datos: DatosRecibo; onClose: () => void }) {
  const imprimir = () => {
    const ventana = window.open('', '_blank', 'width=400,height=600');
    if (!ventana) return;

    const fechaFormateada = new Date(datos.fecha).toLocaleString('es-MX', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });

    // HTML optimizado para impresora térmica de 58mm (56mm útiles)
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Recibo ${datos.folio}</title>
        <style>
          @page {
            size: 58mm auto;
            margin: 0;
          }
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
            /* CRÍTICO: Desactivar anti-aliasing para nitidez en térmica */
            -webkit-font-smoothing: none;
            -moz-osx-font-smoothing: grayscale;
          }
          body {
            font-family: 'Courier New', Courier, monospace;
            width: 56mm;
            padding: 2mm;
            font-size: 11px;
            color: #000;
            background: #fff;
            line-height: 1.3;
          }
          .header {
            text-align: center;
            border-bottom: 1px dashed #000;
            padding-bottom: 2mm;
            margin-bottom: 2mm;
          }
          .empresa {
            font-size: 13px;
            font-weight: bold;
            letter-spacing: 0.5px;
            color: #000;
          }
          .subtitulo {
            font-size: 10px;
            margin-top: 1mm;
            color: #000;
            font-weight: bold;
          }
          .info-row {
            display: flex;
            justify-content: space-between;
            margin: 1mm 0;
            font-size: 10px;
            color: #000;
          }
          .divider {
            border-top: 1px dashed #000;
            margin: 2mm 0;
          }
          .titulo-seccion {
            font-weight: bold;
            text-transform: uppercase;
            font-size: 10px;
            margin-bottom: 1mm;
            color: #000;
          }
          .total-row {
            display: flex;
            justify-content: space-between;
            font-weight: bold;
            margin: 1mm 0;
            font-size: 11px;
            color: #000;
          }
          .total-final {
            font-size: 13px;
            border-top: 1px dashed #000;
            border-bottom: 1px dashed #000;
            padding: 2mm 0;
            margin: 2mm 0;
          }
          .total-final .total-row {
            font-size: 13px;
          }
          .footer {
            text-align: center;
            margin-top: 3mm;
            font-size: 9px;
            color: #000;
          }
          .barcode {
            text-align: center;
            font-size: 10px;
            letter-spacing: 1px;
            margin-top: 2mm;
            color: #000;
            font-weight: bold;
          }
          /* Evitar saltos de página dentro del recibo */
          .no-break {
            page-break-inside: avoid;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="empresa">TRAMITES VISA</div>
          <div class="empresa">TIJUANA</div>
          <div class="subtitulo">RECIBO DE PAGO</div>
        </div>

        <div class="info-row">
          <span>Folio:</span>
          <span><b>${datos.folio}</b></span>
        </div>
        <div class="info-row">
          <span>Fecha:</span>
          <span>${fechaFormateada}</span>
        </div>
        
        <div class="divider"></div>
        <div class="titulo-seccion">Cliente</div>
        <div class="info-row">
          <span>Nombre:</span>
        </div>
        <div style="font-size: 10px; font-weight: bold; margin-bottom: 1mm; color: #000; word-wrap: break-word;">
          ${datos.cliente.nombre}
        </div>
        ${datos.cliente.telefono ? `
        <div class="info-row">
          <span>Tel:</span>
          <span>${datos.cliente.telefono}</span>
        </div>
        ` : ''}
        
        <div class="divider"></div>
        <div class="titulo-seccion">Detalle</div>
        <div class="info-row">
          <span>Costo total:</span>
          <span>$${datos.costoTotal.toLocaleString()}</span>
        </div>
        <div class="info-row">
          <span>Saldo anterior:</span>
          <span>$${datos.saldoAnterior.toLocaleString()}</span>
        </div>
        <div class="info-row">
          <span>Metodo pago:</span>
          <span>${datos.metodoPago}</span>
        </div>
        
        <div class="total-final">
          <div class="total-row">
            <span>ABONADO:</span>
            <span>$${datos.montoAbonado.toLocaleString()}</span>
          </div>
        </div>
        
        <div class="total-row">
          <span>Saldo restante:</span>
          <span><b>$${datos.nuevoSaldo.toLocaleString()}</b></span>
        </div>
        ${datos.nuevoSaldo <= 0 ? '<div style="text-align:center; margin-top:2mm; font-weight:bold; font-size: 11px; color: #000;">*** LIQUIDADO ***</div>' : ''}
        
        <div class="divider"></div>
        <div class="footer">
          <div>Gracias por su preferencia</div>
          <div style="margin-top:1mm;">Este documento es su comprobante</div>
          <div class="barcode">||||| ${datos.folio} |||||</div>
        </div>
      </body>
      </html>
    `;

    ventana.document.write(html);
    ventana.document.close();
    
    setTimeout(() => {
      ventana.focus();
      ventana.print();
    }, 300);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl relative">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-rose-500"
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="text-center mb-6">
          <div className="inline-flex p-4 bg-emerald-100 rounded-full mb-3">
            <svg className="h-8 w-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Pago Registrado</h3>
          <p className="text-xs font-bold text-slate-500 mt-1">Folio: {datos.folio}</p>
        </div>

        <div className="bg-slate-50 rounded-2xl p-5 space-y-2 text-sm mb-6">
          <div className="flex justify-between">
            <span className="text-slate-500 font-bold">Cliente:</span>
            <span className="font-black text-slate-800">{datos.cliente.nombre}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 font-bold">Monto abonado:</span>
            <span className="font-black text-emerald-600">${datos.montoAbonado.toLocaleString()}</span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2">
            <span className="text-slate-500 font-bold">Saldo restante:</span>
            <span className={`font-black ${datos.nuevoSaldo <= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              ${datos.nuevoSaldo.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="flex gap-3">
          <button 
            onClick={onClose}
            className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition"
          >
            Cerrar
          </button>
          <button 
            onClick={imprimir}
            className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition shadow-lg flex items-center justify-center gap-2"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Imprimir
          </button>
        </div>
      </div>
    </div>
  );
}