/** Programs shown in the lessons. The Solidity ones compile with solc 0.8, and the Python one runs on Python 3.8 or later. */

export const ESCROW = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Escrow {
    enum State { Created, Funded, Released, Refunded }

    address payable public immutable buyer;
    address payable public immutable seller;
    uint256 public immutable price;
    State public state;

    event Moved(State to);

    constructor(address payable seller_, uint256 price_) {
        buyer = payable(msg.sender);
        seller = seller_;
        price = price_;
    }

    function deposit() external payable {
        require(msg.sender == buyer, "only buyer");
        require(state == State.Created, "wrong state");
        require(msg.value == price, "wrong amount");
        state = State.Funded;
        emit Moved(state);
    }

    function confirmDelivery() external {
        require(msg.sender == buyer, "only buyer");
        require(state == State.Funded, "wrong state");
        state = State.Released;
        emit Moved(state);
        (bool ok, ) = seller.call{value: price}("");
        require(ok, "transfer failed");
    }

    function refund() external {
        require(msg.sender == seller, "only seller");
        require(state == State.Funded, "wrong state");
        state = State.Refunded;
        emit Moved(state);
        (bool ok, ) = buyer.call{value: price}("");
        require(ok, "transfer failed");
    }
}`;

export const VAULT_BAD = `function withdraw() external {
    uint256 amount = balances[msg.sender];
    require(amount > 0, "nothing");
    (bool ok, ) = msg.sender.call{value: amount}("");
    require(ok, "transfer failed");
    balances[msg.sender] = 0;
}`;

export const VAULT_GOOD = `function withdraw() external {
    uint256 amount = balances[msg.sender];
    require(amount > 0, "nothing");
    balances[msg.sender] = 0;
    (bool ok, ) = msg.sender.call{value: amount}("");
    require(ok, "transfer failed");
}`;

export const PYTHON = `import hashlib
import json
import time


class Blockchain:
    def __init__(self, zeros=4):
        self.zeros = zeros
        self.pending = []
        self.chain = []
        self.mine("genesis")

    @staticmethod
    def hash(block):
        text = json.dumps(block, sort_keys=True)
        return hashlib.sha256(text.encode()).hexdigest()

    def balance(self, name):
        total = 0
        payments = [p for block in self.chain for p in block["payments"]]
        for payment in payments + self.pending:
            if payment["to"] == name:
                total += payment["coins"]
            if payment["from"] == name:
                total -= payment["coins"]
        return total

    def pay(self, sender, receiver, coins):
        if coins <= 0 or self.balance(sender) < coins:
            raise ValueError(f"{sender} cannot pay {coins}")
        self.pending.append({"from": sender, "to": receiver, "coins": coins})

    def mine(self, miner):
        reward = {"from": "new coins", "to": miner, "coins": 50}
        block = {
            "index": len(self.chain),
            "time": time.time(),
            "payments": [reward] + self.pending,
            "previous": self.hash(self.chain[-1]) if self.chain else "0" * 64,
            "nonce": 0,
        }
        while not self.hash(block).startswith("0" * self.zeros):
            block["nonce"] += 1
        self.chain.append(block)
        self.pending = []
        return block

    def is_valid(self):
        for i, block in enumerate(self.chain):
            if not self.hash(block).startswith("0" * self.zeros):
                return False
            if i > 0 and block["previous"] != self.hash(self.chain[i - 1]):
                return False
        return True


if __name__ == "__main__":
    ledger = Blockchain()
    ledger.mine("Asha")
    ledger.pay("Asha", "Bala", 20)
    ledger.mine("Bala")
    print("Asha:", ledger.balance("Asha"))
    print("Bala:", ledger.balance("Bala"))
    print("Valid:", ledger.is_valid())

    ledger.chain[2]["payments"][1]["coins"] = 2000
    print("Valid after cheating:", ledger.is_valid())`;
