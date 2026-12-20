package com.neverlucky.login.repository;

import com.neverlucky.login.model.NicknameChange;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NicknameChangeRepository extends JpaRepository<NicknameChange, Long> {

    long countByUserIdAndPaidTrue(Long userId);

    @Modifying
    @Query("DELETE FROM NicknameChange n WHERE n.userId = :userId")
    void deleteAllOf(@Param("userId") Long userId);
}
