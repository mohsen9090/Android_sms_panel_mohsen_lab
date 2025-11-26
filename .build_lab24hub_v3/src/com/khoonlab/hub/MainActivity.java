package com.khoonlab.hub;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;

public class MainActivity extends Activity {

    private void openPortal(String url) {
        Intent i = new Intent(this, WebPortalActivity.class);
        i.putExtra("url", url);
        startActivity(i);
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        setContentView(R.layout.activity_main);

        Button btnPatient = findViewById(R.id.btnPatient);
        Button btnClerk  = findViewById(R.id.btnClerk);
        Button btnPhleb  = findViewById(R.id.btnPhleb);
        Button btnLab    = findViewById(R.id.btnLab);
        Button btnAdmin  = findViewById(R.id.btnAdmin);

        btnPatient.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { openPortal("https://patient.khoongironline.com"); }
        });
        btnClerk.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { openPortal("https://clerk.khoongironline.com"); }
        });
        btnPhleb.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { openPortal("https://phleb.khoongironline.com"); }
        });
        btnLab.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { openPortal("https://lab.khoongironline.com"); }
        });
        btnAdmin.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { openPortal("https://admin.khoongironline.com"); }
        });
    }
}
