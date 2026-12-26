package com.axion.app

import android.app.Activity
import android.os.Bundle
import android.widget.ScrollView
import android.widget.TextView

// Tela exigida pelo Health Connect para explicar o uso das permissões.
class HealthRationaleActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val text = TextView(this)
        val pad = (24 * resources.displayMetrics.density).toInt()
        text.setPadding(pad, pad * 2, pad, pad)
        text.textSize = 16f
        text.text = "Uso dos dados de saúde no Axion\n\n" +
            "O Axion lê sono, peso, passos e treinos do Health Connect quando você toca em importar " +
            "e, depois de autorizado, ao abrir o app, para mostrar no seu histórico.\n\n" +
            "Ele também grava suas corridas no Health Connect quando você toca em enviar.\n\n" +
            "Os dados ficam neste aparelho e não são enviados a servidores do Axion. " +
            "Eles entram nos backups que você criar; a exportação pode ser protegida com senha.\n\n" +
            "Você pode retirar a permissão a qualquer momento nas configurações do Health Connect."
        val scroll = ScrollView(this)
        scroll.addView(text)
        setContentView(scroll)
    }
}
