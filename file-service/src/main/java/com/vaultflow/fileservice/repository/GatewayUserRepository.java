package com.vaultflow.fileservice.repository;

import com.vaultflow.fileservice.model.GatewayUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface GatewayUserRepository extends JpaRepository<GatewayUser, UUID> {
    List<GatewayUser> findAllByIdIn(List<UUID> ids);
}

