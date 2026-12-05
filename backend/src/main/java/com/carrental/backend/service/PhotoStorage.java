package com.carrental.backend.service;

import com.carrental.backend.config.UploadProperties;
import com.carrental.backend.exception.InvalidFieldException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

/**
 * Stores car photos on disk under {@code <uploads dir>/cars} and returns their public URL
 * ({@code /uploads/cars/<random>.jpg}). The file type is checked from its content, not its name.
 */
@Component
public class PhotoStorage {

    public static final String URL_PREFIX = "/uploads/cars/";
    private static final Logger log = LoggerFactory.getLogger(PhotoStorage.class);

    private final Path folder;

    public PhotoStorage(UploadProperties properties) {
        this.folder = Path.of(properties.dir()).toAbsolutePath().normalize().resolve("cars");
    }

    public String store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new InvalidFieldException("file", "The file is empty");
        }
        byte[] head = new byte[12];
        int read;
        try (InputStream in = file.getInputStream()) {
            read = in.readNBytes(head, 0, head.length);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        String extension = detectExtension(head, read);
        if (extension == null) {
            throw new InvalidFieldException("file", "Only JPEG, PNG and WebP images are accepted");
        }
        String name = UUID.randomUUID() + "." + extension;
        try {
            Files.createDirectories(folder);
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, folder.resolve(name));
            }
        } catch (IOException e) {
            throw new UncheckedIOException("Could not store the photo", e);
        }
        return URL_PREFIX + name;
    }

    /** Deletes a photo previously stored here; URLs of bundled images (/cars/...) are ignored. */
    public void deleteIfOwned(String url) {
        if (url == null || !url.startsWith(URL_PREFIX)) {
            return;
        }
        String name = url.substring(URL_PREFIX.length());
        if (!name.matches("[0-9a-f-]{36}\\.(jpg|png|webp)")) {
            return;
        }
        try {
            Files.deleteIfExists(folder.resolve(name));
        } catch (IOException e) {
            log.warn("Could not delete photo {}: {}", name, e.getMessage());
        }
    }

    private static String detectExtension(byte[] b, int n) {
        if (n >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return "jpg";
        }
        if (n >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') {
            return "png";
        }
        if (n >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return "webp";
        }
        return null;
    }
}
