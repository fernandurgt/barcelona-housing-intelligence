package com.fernandosilva.housing.common;

import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/info")
public class InfoController {

    @GetMapping
    Map<String, String> info() {
        return Map.of(
                "name", "Barcelona Housing Intelligence Platform",
                "version", "0.1.0",
                "status", "scaffold");
    }
}
