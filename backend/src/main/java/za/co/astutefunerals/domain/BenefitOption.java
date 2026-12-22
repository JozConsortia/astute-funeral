package za.co.astutefunerals.domain;

/** How the policy pays out: a funeral arranged with our partners, or cash to the beneficiary. */
public enum BenefitOption implements Labelled {

	BURIAL_SERVICE("Burial service"), CASH_BENEFIT("Cash benefit");

	private final String label;

	BenefitOption(String label) {
		this.label = label;
	}

	@Override
	public String label() {
		return label;
	}

}
