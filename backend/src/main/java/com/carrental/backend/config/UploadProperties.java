package com.carrental.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** @param dir folder where uploaded car photos are stored (served at /uploads/**) */
@ConfigurationProperties(prefix = "app.uploads")
public record UploadProperties(String dir) {
}
